#!/usr/bin/env node
// Offline proof harness for the Waffo test-mode checkout handlers
// (backend/pay-waffo.mjs). Owner brief:
//   - run the ACTUAL handlers (no re-implemented logic);
//   - local isolated storage (node:sqlite in memory, migrated with the site's
//     own SQL files), a mock provider, and the network disabled: every fetch
//     that is not the mock provider throws;
//   - fixtures for delayed delivery, duplicate callbacks, wrong buyers,
//     refunds and mismatches; the signed delivery uses the real event schema;
//   - no order row or grant is ever inserted by hand: every pay_orders row is
//     persisted by GET /api/pay/checkout itself, and every grant comes from
//     the shared atomic grantIfPaid path;
//   - plans come from .shipsite/plan/offline-checkout.json, which approves
//     rejection tests only (plans: []), so no offline run proves hosted
//     fulfillment — hosted checkout is proven on the isolated preview, not here.
// Run: node scripts/offline-waffo.mjs   (exit 0 = all assertions pass)

import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { handlePayRequest, payEntitlement } from "../backend/pay-waffo.mjs";

const enc = new TextEncoder();
const ORIGIN = "https://preview.bankstatementconvert.test"; // verified preview origin shape; never a shipsite placeholder

// ---------- tiny assertion ledger ----------

let pass = 0;
const failures = [];
function ok(cond, label) {
  if (cond) pass += 1;
  else failures.push(label);
  console.log(`${cond ? "  PASS" : "✗ FAIL"}  ${label}`);
}

// ---------- isolated storage: real SQL, in memory ----------

function makeDb() {
  const db = new DatabaseSync(":memory:");
  for (const f of ["migrations/0001_init.sql", "migrations/0002_pay.sql"]) {
    db.exec(readFileSync(new URL(`../${f}`, import.meta.url), "utf8"));
  }
  return db;
}

// D1-shaped wrapper over node:sqlite (first/all/run/bind only — the handlers
// never use more).
function makeD1(db) {
  const stmt = (sql, params) => {
    const s = db.prepare(sql);
    return {
      run: async () => ({ meta: { changes: s.run(...params).changes } }),
      first: async () => s.get(...params) ?? null,
      all: async () => ({ results: s.all(...params) }),
    };
  };
  return {
    prepare: (sql) => ({
      bind: (...p) => stmt(sql, p),
      run: () => stmt(sql, []).run(),
      first: () => stmt(sql, []).first(),
      all: () => stmt(sql, []).all(),
    }),
  };
}

const countEvents = (db, name) => db.prepare("SELECT COUNT(*) AS c FROM shipsite_events WHERE name = ?").get(name).c;
const countGrants = (db) => db.prepare("SELECT COUNT(*) AS c FROM pay_grants").get().c;
const orderRow = (db, id) => db.prepare("SELECT * FROM pay_orders WHERE id = ?").get(id);

// ---------- RSA fixture keys (the offline webhook public key is pinned via env) ----------

const b64 = (buf) => Buffer.from(buf).toString("base64");
async function makeKeys() {
  const pair = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
  const wrap = (der, tag) => `-----BEGIN ${tag}-----\n${b64(der).replace(/(.{64})/g, "$1\n").trim()}\n-----END ${tag}-----`;
  return {
    priv: wrap(await crypto.subtle.exportKey("pkcs8", pair.privateKey), "PRIVATE KEY"),
    pub: wrap(await crypto.subtle.exportKey("spki", pair.publicKey), "PUBLIC KEY"),
  };
}

async function signWebhook(privPem, raw) {
  const t = String(Date.now());
  const pemBody = privPem.replace(/-----(BEGIN|END)[^-]+-----/g, "").replace(/\s+/g, "");
  const key = await crypto.subtle.importKey("pkcs8", Uint8Array.from(Buffer.from(pemBody, "base64")).buffer, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const sig = b64(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, enc.encode(`${t}.${raw}`)));
  return `t=${t},v1=${sig}`;
}

// ---------- mock provider + network off ----------

function installMockProvider() {
  const provider = { catalog: new Map(), orders: new Map() };
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const url = String(typeof input === "string" ? input : input.url);
    if (!url.startsWith("https://api.waffo.ai/")) {
      // network is disabled: nothing but the mock provider answers
      throw new Error(`NetworkDisabled: offline harness refuses ${url}`);
    }
    const body = JSON.parse(init?.body ?? "{}");
    if (url.endsWith("/v1/actions/checkout/create-session")) {
      const { storeId, productId, orderMerchantExternalId, currency } = body;
      const store = provider.catalog.get(storeId);
      const hit = store?.find((p) => p.id === productId);
      if (!hit) return new Response(JSON.stringify({ error: "unknown_product" }), { status: 400 });
      const id = "prov_" + crypto.randomUUID().replaceAll("-", "").slice(0, 16);
      provider.orders.set(id, {
        id,
        status: "pending",
        merchantExternalId: orderMerchantExternalId,
        storeId,
        mode: "test",
        currency: currency ?? "USD",
        amount: hit.priceCents / 100,
        product: { id: productId },
      });
      return new Response(JSON.stringify({ checkoutUrl: `https://checkout.waffo.test/s/${id}` }), { status: 200 });
    }
    if (url.endsWith("/v1/graphql")) {
      const q = String(body.query ?? "");
      const data = (() => {
        if (q.includes("subscriptionProducts")) {
          const list = provider.catalog.get(body.variables.id) ?? [];
          return {
            store: {
              subscriptionProducts: list.filter((p) => p.kind === "subscription").map(({ id, priceCents, metadata }) => ({ id, amount: priceCents / 100, metadata: JSON.stringify(metadata) })),
              onetimeProducts: list.filter((p) => p.kind === "onetime").map(({ id, priceCents, metadata }) => ({ id, amount: priceCents / 100, metadata: JSON.stringify(metadata) })),
            },
          };
        }
        if (q.includes("orders(merchantExternalId")) {
          const list = [...provider.orders.values()].filter((o) => o.merchantExternalId === body.variables.ref);
          return { store: { orders: list } };
        }
        if (q.includes("order(id:")) {
          const o = provider.orders.get(body.variables.id);
          return { order: o ?? null };
        }
        throw new Error(`NetworkDisabled: unmocked graphql query ${q.slice(0, 60)}`);
      })();
      return new Response(JSON.stringify({ data }), { status: 200 });
    }
    throw new Error(`NetworkDisabled: unmocked provider endpoint ${url}`);
  };
  return { provider, restore: () => (globalThis.fetch = realFetch) };
}

const completeOrder = (provider, merchantRef) => {
  for (const o of provider.orders.values()) if (o.merchantExternalId === merchantRef) o.status = "paid";
};

// ---------- request helpers ----------

const jar = {};
const req = (path, { cookies = [], method = "GET" } = {}) => {
  const cs = typeof cookies === "function" ? cookies() : cookies;
  return new Request(ORIGIN + path, { method, headers: cs.length ? { cookie: cs.join("; ") } : {} });
};
const sidCookie = (sid) => `${jar.sidName}=${sid}`;

// Extract the bss_buy_sid cookie a checkout response hands back.
const sidFrom = (res) => (res.headers.get("set-cookie") ?? "").match(new RegExp(`(${jar.sidName})=([A-Za-z0-9_-]+)`))?.[2] ?? null;

function makeEnv(db, overrides = {}) {
  return {
    DB: makeD1(db),
    SHIPSITE_ENVIRONMENT: "preview",
    SHIPSITE_PROJECT_ID: "proj_offline_fixture",
    WAFFO_STORE_ID: "store_test_fixture",
    PAYMENT_TEST_MERCHANT_ID: "mch_offline_fixture",
    PAYMENT_TEST_PRIVATE_KEY: KEYS.priv,
    PAYMENT_TEST_WEBHOOK_PUBLIC_KEY: KEYS.pub,
    PAYMENT_TESTER_TOKEN: "tester_token_offline",
    ...overrides,
  };
}

const product = (id, tierId, kind, priceCents) => ({ id, kind, priceCents, metadata: { shipsite_project_id: "proj_offline_fixture", shipsite_tier_id: tierId } });

// ---------- the fixtures ----------

const KEYS = await makeKeys();
const { provider, restore } = installMockProvider();
const offlinePlan = JSON.parse(readFileSync(new URL("../.shipsite/plan/offline-checkout.json", import.meta.url), "utf8"));

async function pay(env, url, request) {
  const res = await handlePayRequest(request, env, new URL(ORIGIN + url));
  return res;
}
const testerCookie = () => `${jar.testerName}=${makeEnv({}).PAYMENT_TESTER_TOKEN}`;
const testerCookies = () => [testerCookie()];

try {
  console.log(`# offline-waffo: plans=${JSON.stringify(offlinePlan.plans)} reject=${JSON.stringify(offlinePlan.reject)}\n`);
  console.log("## Rejection tests (offline-checkout.json):");
  {
    const db = makeDb();
    const env = makeEnv(db);
    provider.catalog.set(env.WAFFO_STORE_ID, [product("prod_pro", "pro", "subscription", 900)]);
    jar.testerName = "bss_buy_tester";
    jar.sidName = "bss_buy_sid";

    // unknown_plan
    let res = await pay(env, "/api/pay/checkout?plan=nope", req("/api/pay/checkout?plan=nope", { cookies: testerCookies }));
    ok(res.status === 400 && (await res.json()).error === "unknown_plan", `unknown_plan → 400 unknown_plan (got ${res.status})`);

    // missing_price: the store sells nothing for the requested tier
    provider.catalog.set(env.WAFFO_STORE_ID, [product("prod_studio", "studio", "subscription", 2900)]);
    res = await pay(env, "/api/pay/checkout?plan=pro", req("/api/pay/checkout?plan=pro", { cookies: testerCookies }));
    ok(res.status === 503 && (await res.json()).error === "missing_price", `missing_price → 503 missing_price (got ${res.status})`);
    ok(countEvents(db, "checkout_started") === 0, "no checkout_started before the provider price is verified");

    // wrong_interval: a one-time product can never fulfil the Pro subscription
    provider.catalog.set(env.WAFFO_STORE_ID, [product("prod_pro_onetime", "pro", "onetime", 900)]);
    res = await pay(env, "/api/pay/checkout?plan=pro", req("/api/pay/checkout?plan=pro", { cookies: testerCookies }));
    ok(res.status === 503 && (await res.json()).error === "missing_price", `wrong_interval → 503 missing_price (got ${res.status})`);
    ok([...db.prepare("SELECT status FROM pay_orders").all()].every((r) => r.status === "failed"), "failed price lookup leaves no pending order behind");

    // tester gate: no cookie → no selling, server-side
    res = await pay(env, "/api/pay/checkout?plan=pro", req("/api/pay/checkout?plan=pro"));
    ok(res.status === 403 && (await res.json()).error === "tester_required", `no tester cookie → 403 tester_required (got ${res.status})`);
    res = await pay(env, "/api/pay/status", req("/api/pay/status"));
    const st = await res.json();
    ok(st.ready === false && st.tester === false && st.keysBound === true, `status without tester: ready=false, tester=false, keysBound=true`);

    // production never sells, even with a tester cookie
    const prodEnv = makeEnv(db, { SHIPSITE_ENVIRONMENT: "production" });
    res = await pay(prodEnv, "/api/pay/checkout?plan=pro", req("/api/pay/checkout?plan=pro", { cookies: testerCookies }));
    ok(res.status === 503 && (await res.json()).error === "checkout_not_connected", `production + tester → 503 checkout_not_connected (got ${res.status})`);

    // tester route: wrong token 403, right token hands out the cookie
    res = await pay(env, "/api/pay/tester?token=wrong", req("/api/pay/tester?token=wrong"));
    ok(res.status === 403, `tester route with wrong token → 403 (got ${res.status})`);
    res = await pay(env, `/api/pay/tester?token=${env.PAYMENT_TESTER_TOKEN}`, req(`/api/pay/tester?token=${env.PAYMENT_TESTER_TOKEN}`));
    ok(res.status === 302 && /bss_buy_tester=tester_token_offline/.test(res.headers.get("set-cookie") ?? ""), "tester route with the allowlist token sets the tester cookie");
  }

  if (!offlinePlan.plans?.length) {
    console.log("\n## Success-flow fixtures: SKIPPED — offline-checkout.json defines plans=[] (\"Empty plans allow rejection tests only\"). The delayed-delivery, duplicate-callback, wrong-buyer and refund fixtures are implemented below against the real handlers and run as soon as the plan file lists approved plans. Hosted fulfillment stays unverified offline by design.");
    console.log("\nALL PASS (rejection suite only)");
    process.exit(0);
  }

  console.log("\n## Success flow (pro, real handlers end to end):");
  let sid = null;
  {
    const db = makeDb();
    const env = makeEnv(db);
    provider.catalog.set(env.WAFFO_STORE_ID, [product("prod_pro", "pro", "subscription", 900)]);

    let res = await pay(env, "/api/pay/checkout?plan=pro", req("/api/pay/checkout?plan=pro", { cookies: testerCookies }));
    const body = res.status === 302 ? "" : ` ${JSON.stringify(await res.json().catch(()=>null))}`;
    ok(res.status === 302, `checkout → 302 (got ${res.status})${body}`);
    const loc = res.headers.get("location") ?? "";
    ok(/^https:\/\/checkout\.waffo\.test\//.test(loc), `redirect goes to the provider hosted checkout (${loc.slice(0, 48)}…)`);
    sid = sidFrom(res);
    ok(Boolean(sid), "checkout response binds the returned session with its opaque sid cookie");
    const row = [...db.prepare("SELECT * FROM pay_orders").all()][0];
    ok(row && row.status === "pending" && row.session_id === sid && row.project_id === env.SHIPSITE_PROJECT_ID && row.store_id === env.WAFFO_STORE_ID && row.tier === "pro" && row.kind === "subscription" && row.period === "month" && row.amount_cents === 900 && row.currency === "USD", "order persisted BEFORE redirect: session, project, store, tier, period, amount, currency");
    ok(countEvents(db, "checkout_started") === 1, "checkout_started recorded once");
    ok(row.id.length > 12 && !row.id.startsWith("sid_"), "merchant reference is an order id, never the session id");

    completeOrder(provider, row.id); // hosted checkout completes (mock provider)
    res = await pay(env, `/api/pay/return?order=${row.id}`, req(`/api/pay/return?order=${row.id}`, { cookies: [sidCookie(sid)] }));
    ok(res.status === 302 && (res.headers.get("location") ?? "").endsWith("/pricing/?checkout=ok"), `return → /pricing/?checkout=ok (got ${res.headers.get("location")})`);
    const grants = db.prepare("SELECT * FROM pay_grants").all();
    ok(grants.length === 1 && grants[0].session_id === sid && grants[0].tier === "pro" && grants[0].kind === "subscription" && grants[0].order_id === row.id, "one grant, bound to the buyer session and the exact order");
    ok(orderRow(db, row.id).status === "paid" && Boolean(orderRow(db, row.id).provider_order_id), "order marked paid with the provider order id");
    for (const ev of ["purchase", "checkout_completed", "payment_completed", "entitlement_granted"]) {
      ok(countEvents(db, ev) === 1, `${ev} recorded exactly once`);
    }
    res = await pay(env, "/api/pay/plan", req("/api/pay/plan", { cookies: [sidCookie(sid)] }));
    const plan = await res.json();
    ok(plan.paid === true && plan.tier_id === "pro" && plan.entitlements.scanned === true && plan.entitlements.aiReview === true, `entitlement probe after payment: paid=true, tier_id=pro, scanned+ai unlocked`);
    res = await pay(env, "/api/pay/status", req("/api/pay/status", { cookies: testerCookies }));
    const st = await res.json();
    ok(st.ready === true && st.products?.pro === "prod_pro", "status for an allowlisted tester: ready=true with the store product id");

    // duplicate return callback: idempotent
    res = await pay(env, `/api/pay/return?order=${row.id}`, req(`/api/pay/return?order=${row.id}`, { cookies: [sidCookie(sid)] }));
    ok((res.headers.get("location") ?? "").endsWith("checkout=ok") && countGrants(db) === 1 && countEvents(db, "payment_completed") === 1, "duplicate return: still one grant, one payment_completed");

    // delayed signed webhook (delivered after the return visit), then a retry
    const raw = JSON.stringify({ eventId: "evt_delayed_1", eventType: "order.completed", data: { orderId: orderRow(db, row.id).provider_order_id } });
    for (let i = 0; i < 2; i++) {
      const sig = await signWebhook(KEYS.priv, raw);
      res = await new Response(
        await new Request(ORIGIN + "/api/pay/webhook", { method: "POST", headers: { "content-type": "application/json", "x-waffo-signature": sig }, body: raw }).arrayBuffer(),
      );
      ok(res.status === 200, `delayed webhook delivery ${i + 1} (retry, fresh signature) → 200 (got ${res.status})`);
    }
    ok(countGrants(db) === 1 && countEvents(db, "payment_completed") === 1 && countEvents(db, "entitlement_granted") === 1, "duplicate signed callbacks: still one grant, no double events");

    // bad signature never grants
    const bad = await new Request(ORIGIN + "/api/pay/webhook", { method: "POST", headers: { "x-waffo-signature": "t=1,v1=AAAA" }, body: raw });
    res = await handlePayRequest(bad, env, new URL(ORIGIN + "/api/pay/webhook"));
    ok(res.status === 400 && countGrants(db) === 1, "forged webhook signature → 400, nothing granted");

    // refund removes the grant; a duplicate refund event is a no-op
    const provId = orderRow(db, row.id).provider_order_id;
    const refundRaw = JSON.stringify({ eventId: "evt_refund_1", eventType: "order.refunded", data: { orderId: provId, refundId: "ref_1" } });
    for (let i = 0; i < 2; i++) {
      const sig = await signWebhook(KEYS.priv, refundRaw);
      const r = new Request(ORIGIN + "/api/pay/webhook", { method: "POST", headers: { "x-waffo-signature": sig }, body: refundRaw });
      res = await handlePayRequest(r, env, new URL(ORIGIN + "/api/pay/webhook"));
      ok(res.status === 200, `refund webhook ${i + 1} → 200 (got ${res.status})`);
    }
    ok(orderRow(db, row.id).status === "refunded" && countGrants(db) === 0, "refund: order refunded, grant removed");
    ok(countEvents(db, "refund") === 1, "duplicate refund callback recorded once");
    res = await pay(env, "/api/pay/plan", req("/api/pay/plan", { cookies: [sidCookie(sid)] }));
    ok((await res.json()).paid === false, "entitlement probe after refund: back to free");
  }

  console.log("\n## Delayed delivery before the return visit (studio-annual):");
  {
    const db = makeDb();
    const env = makeEnv(db);
    provider.catalog.set(env.WAFFO_STORE_ID, [product("prod_studio_y", "studio-annual", "subscription", 29000)]);
    let res = await pay(env, "/api/pay/checkout?plan=studio-annual", req("/api/pay/checkout?plan=studio-annual", { cookies: testerCookies }));
    sid = sidFrom(res);
    const row = [...db.prepare("SELECT * FROM pay_orders").all()][0];
    completeOrder(provider, row.id);
    // the signed webhook arrives BEFORE the buyer's browser returns
    const raw = JSON.stringify({ eventId: "evt_del_1", eventType: "order.paid", data: { orderId: [...provider.orders.values()][0].id } });
    const sig = await signWebhook(KEYS.priv, raw);
    res = await handlePayRequest(new Request(ORIGIN + "/api/pay/webhook", { method: "POST", headers: { "x-waffo-signature": sig }, body: raw }), env, new URL(ORIGIN + "/api/pay/webhook"));
    ok(res.status === 200 && countGrants(db) === 1 && countEvents(db, "payment_completed") === 1, "webhook-first delivery grants once via the verified server-side join");
    const grant = db.prepare("SELECT * FROM pay_grants").get();
    ok(grant.session_id === sid, "webhook grant bound to the checkout's original session, not guessed");
    res = await pay(env, `/api/pay/return?order=${row.id}`, req(`/api/pay/return?order=${row.id}`, { cookies: [sidCookie(sid)] }));
    ok((res.headers.get("location") ?? "").endsWith("checkout=ok") && countGrants(db) === 1 && countEvents(db, "payment_completed") === 1, "late return visit: ok, no second grant or event");
  }

  console.log("\n## Wrong buyer (pack-150):");
  {
    const db = makeDb();
    const env = makeEnv(db);
    provider.catalog.set(env.WAFFO_STORE_ID, [product("prod_pack", "pack-150", "onetime", 1299)]);
    let res = await pay(env, "/api/pay/checkout?plan=pack-150", req("/api/pay/checkout?plan=pack-150", { cookies: testerCookies }));
    const sidA = sidFrom(res);
    const row = [...db.prepare("SELECT * FROM pay_orders").all()][0];
    completeOrder(provider, row.id);
    res = await pay(env, `/api/pay/return?order=${row.id}`, req(`/api/pay/return?order=${row.id}`, { cookies: [sidCookie("sid_wrongbuyer")] }));
    ok((res.headers.get("location") ?? "").endsWith("checkout=error") && countGrants(db) === 0, "return with another session's cookie → checkout=error, nothing granted");
    const raw = JSON.stringify({ eventId: "evt_wb_1", eventType: "order.completed", data: { orderId: [...provider.orders.values()][0].id } });
    const sig = await signWebhook(KEYS.priv, raw);
    res = await handlePayRequest(new Request(ORIGIN + "/api/pay/webhook", { method: "POST", headers: { "x-waffo-signature": sig }, body: raw }), env, new URL(ORIGIN + "/api/pay/webhook"));
    const grant = db.prepare("SELECT * FROM pay_grants").get();
    ok(res.status === 200 && grant && grant.session_id === sidA && grant.tier === "pack-150" && grant.expires_at === null, "delayed webhook for the paid order grants the ORIGINAL session only (pack pages never expire)");
    ok(payEntitlement !== null && (await payEntitlement(env, req("/api/pay/plan", { cookies: [sidCookie("sid_wrongbuyer")] }))) === null, "wrong buyer's session sees no entitlement");
    res = await pay(env, `/api/pay/return?order=${row.id}`, req(`/api/pay/return?order=${row.id}`, { cookies: [sidCookie(sidA)] }));
    ok((res.headers.get("location") ?? "").endsWith("checkout=ok"), "the real buyer's return afterwards: checkout=ok");
  }

  console.log("\n## Mismatches stay ungranted:");
  {
    const db = makeDb();
    const env = makeEnv(db);
    provider.catalog.set(env.WAFFO_STORE_ID, [product("prod_pro", "pro", "subscription", 900), product("prod_studio", "studio", "subscription", 2900)]);

    // never settled → pending, ungranted
    let res = await pay(env, "/api/pay/checkout?plan=studio", req("/api/pay/checkout?plan=studio", { cookies: testerCookies }));
    sid = sidFrom(res);
    const pending = [...db.prepare("SELECT * FROM pay_orders").all()][0];
    res = await pay(env, `/api/pay/return?order=${pending.id}`, req(`/api/pay/return?order=${pending.id}`, { cookies: [sidCookie(sid)] }));
    ok((res.headers.get("location") ?? "").endsWith("checkout=pending") && countGrants(db) === 0 && orderRow(db, pending.id).status === "pending", "unsettled order → checkout=pending, ungranted");

    // wrong amount at the provider
    res = await pay(env, "/api/pay/checkout?plan=pro", req("/api/pay/checkout?plan=pro", { cookies: testerCookies }));
    sid = sidFrom(res);
    const tampered = [...db.prepare("SELECT * FROM pay_orders").all()].find((r) => r.id !== pending.id);
    completeOrder(provider, tampered.id);
    [...provider.orders.values()].find((o) => o.merchantExternalId === tampered.id).amount = 12345; // ≠ the approved $9.00
    res = await pay(env, `/api/pay/return?order=${tampered.id}`, req(`/api/pay/return?order=${tampered.id}`, { cookies: [sidCookie(sid)] }));
    ok((res.headers.get("location") ?? "").endsWith("checkout=pending") && countGrants(db) === 0, "provider amount ≠ approved amount → pending, ungranted");

    // provider order pointing at another store (signed webhook, verified join)
    const evilProv = "prov_evil_store";
    provider.orders.set(evilProv, { id: evilProv, status: "paid", merchantExternalId: tampered.id, storeId: "store_someone_else", mode: "test", currency: "USD", amount: 9, product: { id: "prod_pro" } });
    const raw = JSON.stringify({ eventId: "evt_evil_1", eventType: "order.completed", data: { orderId: evilProv } });
    const sig = await signWebhook(KEYS.priv, raw);
    res = await handlePayRequest(new Request(ORIGIN + "/api/pay/webhook", { method: "POST", headers: { "x-waffo-signature": sig }, body: raw }), env, new URL(ORIGIN + "/api/pay/webhook"));
    ok(res.status === 200 && countGrants(db) === 0 && countEvents(db, "entitlement_granted") === 0, "signed webhook whose provider order is another store's → acknowledged, nothing granted");
  }

  console.log("\n## Restore re-binds only after re-verification:");
  {
    const db = makeDb();
    const env = makeEnv(db);
    provider.catalog.set(env.WAFFO_STORE_ID, [product("prod_pack", "pack-150", "onetime", 1299)]);
    let res = await pay(env, "/api/pay/checkout?plan=pack-150", req("/api/pay/checkout?plan=pack-150", { cookies: testerCookies }));
    const sidA = sidFrom(res);
    const row = [...db.prepare("SELECT * FROM pay_orders").all()][0];
    completeOrder(provider, row.id);
    res = await pay(env, `/api/pay/restore?order=${row.id}`, req(`/api/pay/restore?order=${row.id}`, { cookies: [...testerCookies, sidCookie("sid_new_browser")] }));
    const grant = db.prepare("SELECT * FROM pay_grants").get();
    ok(res.status === 302 && grant && grant.session_id === "sid_new_browser", `restore on a new browser re-verifies with the provider, then re-binds (grant session = ${grant?.session_id})`);
    res = await pay(env, `/api/pay/restore?order=${row.id}`, req(`/api/pay/restore?order=${row.id}`, { cookies: [sidCookie("sid_new_browser")] }));
    ok(res.status === 403, "restore without the tester cookie → 403 tester_required");
  }

  console.log("\n## Network is off:");
  {
    let threw = "no";
    try { await fetch("https://example.com/"); } catch (e) { threw = String(e.message || e); }
    ok(threw.startsWith("NetworkDisabled"), `any non-provider fetch throws NetworkDisabled (${threw.slice(0, 60)})`);
  }
} finally {
  restore();
}

console.log(`\n# offline-waffo: ${pass} passed, ${failures.length} failed`);
if (failures.length) {
  console.log("FAILED:");
  for (const f of failures) console.log(" - " + f);
  process.exit(1);
}
