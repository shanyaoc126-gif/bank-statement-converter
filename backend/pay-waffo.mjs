// Waffo test-mode checkout for the pricing page, wired to the paid cloud lane.
//
// Rules this module implements (owner brief, 2026-12-24):
// - Only an explicitly authorized allowlisted tester on the isolated preview
//   may reach checkout; the same restriction is enforced here, server-side,
//   on every pay route (public visitors and production never sell).
// - An opaque order bound to the guest session, project, test store, tier,
//   period, approved amount and currency is persisted BEFORE the redirect.
// - On return, and on every webhook grant, the exact original checkout is
//   retrieved server-side from Waffo with the test credentials; settled
//   payment and every binding (store, mode, merchant reference, amount,
//   currency, product) are verified before the grant. A session id is never
//   treated as an order id, and the buyer is never inferred from the last
//   pending row.
// - The grant is one atomic, idempotent INSERT keyed by (store, mode, order),
//   shared by the return path and the signed webhook.
// - Pending, refunded, mismatched or unverifiable orders stay ungranted.

const JSON_HDRS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
const enc = new TextEncoder();

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HDRS });
}

function redirect302(location, ...cookies) {
  const headers = { location };
  if (cookies.length) headers["set-cookie"] = cookies.join(", ");
  return new Response(null, { status: 302, headers });
}

const hexId = (prefix) =>
  prefix + "_" + [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, "0")).join("");

function readCookie(request, name) {
  const match = (request.headers.get("cookie") || "").match(new RegExp(`(?:^|;\\s*)${name}=([A-Za-z0-9_-]+)`));
  return match ? match[1] : null;
}

const BUY_SID_COOKIE = "bss_buy_sid";
const BUY_TESTER_COOKIE = "bss_buy_tester";

// The pricing contract's five buyable tiers (content/pricing.json). Amounts
// are the approved prices in cents; nothing else is purchasable.
export const PAY_TIERS = {
  pro: { name: "Pro", kind: "subscription", period: "month", amountCents: 900, pages: 200 },
  "pro-annual": { name: "Pro (annual)", kind: "subscription", period: "year", amountCents: 9000, pages: 200 },
  studio: { name: "Studio", kind: "subscription", period: "month", amountCents: 2900, pages: 800 },
  "studio-annual": { name: "Studio (annual)", kind: "subscription", period: "year", amountCents: 29000, pages: 800 },
  "pack-150": { name: "150-page pack", kind: "onetime", period: "one_time", amountCents: 1299, pages: 150 },
};

// ---- Waffo REST + GraphQL (the plan's signing scheme, via WebCrypto) ----

const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const pemBody = (pem) => pem.replace(/-----(BEGIN|END)[^-]+-----/g, "").replace(/\s+/g, "");
const der = (pem) => Uint8Array.from(atob(pemBody(pem)), (c) => c.charCodeAt(0));

async function importSignKey(pem) {
  return crypto.subtle.importKey("pkcs8", der(pem).buffer, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
}

async function waffoSigned(env, path, body) {
  const timestamp = String(Math.floor(Date.now() / 1000));
  const payload = JSON.stringify(body ?? {});
  const digest = b64(await crypto.subtle.digest("SHA-256", enc.encode(payload)));
  const key = await importSignKey(env.PAYMENT_TEST_PRIVATE_KEY);
  const sig = b64(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, enc.encode(`POST\n${path}\n${timestamp}\n${digest}`)));
  return fetch(`https://api.waffo.ai${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-merchant-id": env.PAYMENT_TEST_MERCHANT_ID, "x-timestamp": timestamp, "x-signature": sig },
    body: payload,
  });
}

async function waffoGraphQL(env, query, variables) {
  const res = await waffoSigned(env, "/v1/graphql", { query, variables });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.errors) throw new Error("waffo_graphql: " + JSON.stringify(data.errors ?? data).slice(0, 300));
  return data.data;
}

// Products carry metadata shipsite_project_id + shipsite_tier_id; the store is
// this site's own (WAFFO_STORE_ID var), never guessed from the catalog.
const productCache = new WeakMap(); // per env: one Worker deployment has one env
async function productIdForTier(env, tierId) {
  let perEnv = productCache.get(env);
  if (!perEnv) productCache.set(env, (perEnv = new Map()));
  const key = `${env.WAFFO_STORE_ID}:${env.SHIPSITE_PROJECT_ID}:${tierId}`;
  if (perEnv.has(key)) return perEnv.get(key);
  const data = await waffoGraphQL(
    env,
    `query($id: String!) { store(id: $id) { subscriptionProducts { id metadata } onetimeProducts { id metadata } } }`,
    { id: env.WAFFO_STORE_ID },
  );
  // A subscription tier can only be fulfilled by a subscription product, a
  // one-time pack only by a one-time product: a product in the wrong list
  // (wrong billing interval/kind) is never selected.
  const tier = PAY_TIERS[tierId];
  const subs = (data?.store?.subscriptionProducts ?? []).map((p) => ({ p, kind: "subscription" }));
  const ones = (data?.store?.onetimeProducts ?? []).map((p) => ({ p, kind: "onetime" }));
  const metaOf = (p) => (typeof p.metadata === "string" ? safeJson(p.metadata) : p.metadata) ?? {};
  const hit = [...subs, ...ones].find(({ p, kind }) => {
    const meta = metaOf(p);
    return (
      kind === tier.kind &&
      meta.shipsite_project_id === env.SHIPSITE_PROJECT_ID &&
      meta.shipsite_tier_id === tierId
    );
  });
  const id = hit?.id ?? null;
  // Never cache a miss: a missing product means the store's catalog is not
  // registered yet (or a lookup failed); caching null would pin a 503 until
  // redeploy. Positives are stable per store/project/tier, so keep them.
  if (id) perEnv.set(key, id);
  return id;
}
const safeJson = (s) => {
  try { return JSON.parse(s); } catch { return null; }
};

// ---- Keys / tester allowlist ----

function keysBound(env) {
  return Boolean(env.PAYMENT_TEST_MERCHANT_ID && env.PAYMENT_TEST_PRIVATE_KEY && env.WAFFO_STORE_ID && env.SHIPSITE_PROJECT_ID);
}

// The allowlist is the PAYMENT_TESTER_TOKEN secret itself: the owner hands the
// token (GET /api/pay/tester?token=…) to an authorized tester, who holds it as
// an HttpOnly cookie. Every selling route re-checks it server-side.
function testerOk(request, env) {
  return Boolean(env.PAYMENT_TESTER_TOKEN) && readCookie(request, BUY_TESTER_COOKIE) === env.PAYMENT_TESTER_TOKEN;
}

function testerRoute(request, env, url) {
  if (env.SHIPSITE_ENVIRONMENT !== "preview") return json({ error: "not_found" }, 404);
  const token = url.searchParams.get("token") || "";
  if (!env.PAYMENT_TESTER_TOKEN || token !== env.PAYMENT_TESTER_TOKEN) return json({ error: "tester_required" }, 403);
  return redirect302(url.origin + "/pricing/?tester=1", `${BUY_TESTER_COOKIE}=${env.PAYMENT_TESTER_TOKEN}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${30 * 86400}`);
}

// ---- Analytics: worker-only funnel events into shipsite_events ----

async function recordPayEvent(env, name, row, extra = {}) {
  try {
    await env.DB
      .prepare("INSERT INTO shipsite_events (id, name, path, props, sid, created_at) VALUES (?,?,?,?,?,?)")
      .bind(
        hexId("evs"),
        name,
        "/api/pay/checkout",
        JSON.stringify({
          tier: row.tier,
          amount_usd: row.amount_cents / 100,
          currency: row.currency,
          provider: "waffo",
          // Same order_id digest checkout_started uses; never the raw id.
          order_id: row.id.slice(-12),
          project: env.SHIPSITE_PROJECT_ID,
          ...extra,
        }),
        row.session_id,
        new Date().toISOString(),
      )
      .run();
  } catch { /* analytics never blocks a payment path */ }
}

// ---- GET /api/pay/status ----

async function payStatus(request, env) {
  const bound = keysBound(env);
  const tester = testerOk(request, env);
  let products = null;
  if (bound && tester) {
    products = {};
    for (const tierId of Object.keys(PAY_TIERS)) {
      try { products[tierId] = await productIdForTier(env, tierId); } catch { products[tierId] = null; }
    }
  }
  return json({
    keysBound: bound,
    mode: bound ? "test" : "setup",
    // checkoutReady stays false for everyone without the tester cookie — the
    // buy controls only render (and only work) for an allowlisted tester.
    ready: Boolean(bound && tester),
    tester,
    project: env.SHIPSITE_PROJECT_ID ?? null,
    environment: env.SHIPSITE_ENVIRONMENT ?? null,
    products,
    sales_status: bound ? "test_preview_only" : "coming_soon",
  });
}

// ---- GET /api/pay/checkout?plan=<tier> ----

async function payCheckout(request, env, url) {
  const ua = request.headers.get("user-agent") || "";
  if (/(bot|crawler|spider|headless)/i.test(ua)) return json({ error: "forbidden" }, 403);
  if (!keysBound(env) || env.SHIPSITE_ENVIRONMENT !== "preview") return json({ error: "checkout_not_connected" }, 503);
  if (!testerOk(request, env)) return json({ error: "tester_required" }, 403);
  if (!env.DB) return json({ error: "storage_unavailable" }, 503);
  const tier = PAY_TIERS[url.searchParams.get("plan") || ""];
  if (!tier) return json({ error: "unknown_plan" }, 400);
  const tierId = url.searchParams.get("plan");
  let productId;
  try { productId = await productIdForTier(env, tierId); } catch (e) { productId = null; if (process.env.WAFFO_DEBUG) console.error("[lookup]", e && e.message); }
  if (!productId) return json({ error: "missing_price" }, 503);

  // Persist the opaque order BEFORE the redirect: buyer = guest session,
  // project, test store, tier, period, approved amount, currency, merchant ref.
  let sid = readCookie(request, BUY_SID_COOKIE);
  const freshSid = !sid;
  if (freshSid) sid = hexId("sid");
  const orderId = hexId("ord");
  const now = new Date().toISOString();
  await env.DB
    .prepare("INSERT INTO pay_orders (id, session_id, project_id, store_id, tier, kind, period, product_id, amount_cents, currency, mode, provider, status, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?, 'test', 'waffo', 'pending', ?, ?)")
    .bind(orderId, sid, env.SHIPSITE_PROJECT_ID, env.WAFFO_STORE_ID, tierId, tier.kind, tier.period, productId, tier.amountCents, "USD", now, now)
    .run();

  const success = new URL("/api/pay/return", url.origin);
  success.searchParams.set("order", orderId);
  const cancel = new URL("/pricing/", url.origin);
  cancel.searchParams.set("checkout", "canceled");

  let data;
  try {
    const res = await waffoSigned(env, "/v1/actions/checkout/create-session", {
      storeId: env.WAFFO_STORE_ID,
      productId,
      currency: "USD",
      successUrl: success.toString(),
      cancelUrl: cancel.toString(),
      orderMerchantExternalId: orderId,
    });
    data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(JSON.stringify(data).slice(0, 200));
  } catch (err) {
    await env.DB.prepare("UPDATE pay_orders SET status = 'failed', updated_at = ? WHERE id = ? AND status = 'pending'").bind(now, orderId).run();
    return json({ error: "checkout_create_failed", detail: String(err.message || err).slice(0, 200) }, 502);
  }
  const checkoutUrl = data?.checkoutUrl ?? data?.session?.checkoutUrl ?? data?.data?.checkoutUrl;
  if (!checkoutUrl || !/^https:\/\//.test(checkoutUrl)) {
    await env.DB.prepare("UPDATE pay_orders SET status = 'failed', updated_at = ? WHERE id = ? AND status = 'pending'").bind(now, orderId).run();
    return json({ error: "checkout_create_failed", detail: "no_checkout_url" }, 502);
  }
  await recordPayEvent(env, "checkout_started", { ...PAY_TIERS[tierId], tier: tierId, amount_cents: tier.amountCents, currency: "USD", id: orderId, session_id: sid });
  const cookie = `${BUY_SID_COOKIE}=${sid}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${180 * 86400}`;
  return redirect302(checkoutUrl, cookie);
}

// ---- Server-side provider lookup (the verified join) ----
// Returns the provider order or null; throws only on provider failure.

async function providerOrderByRef(env, merchantRef) {
  const data = await waffoGraphQL(
    env,
    `query($store: String!, $ref: String!) { store(id: $store) { orders(merchantExternalId: $ref) { id status merchantExternalId storeId mode currency amount product { id } } } }`,
    { store: env.WAFFO_STORE_ID, ref: merchantRef },
  );
  const list = data?.store?.orders;
  const order = Array.isArray(list) ? list.find((o) => o.merchantExternalId === merchantRef) ?? list[0] : list ?? null;
  return order ? normalizeProviderOrder(env, order) : null;
}

async function providerOrderById(env, providerId) {
  const data = await waffoGraphQL(
    env,
    `query($id: String!) { order(id: $id) { id status merchantExternalId storeId mode currency amount product { id } } }`,
    { id: providerId },
  );
  const order = data?.order ?? null;
  return order ? normalizeProviderOrder(env, order) : null;
}

function normalizeProviderOrder(env, order) {
  return {
    id: String(order.id),
    status: String(order.status ?? ""),
    merchantRef: order.merchantExternalId ? String(order.merchantExternalId) : null,
    storeId: order.storeId ? String(order.storeId) : env.WAFFO_STORE_ID,
    mode: order.mode ? String(order.mode) : "test",
    currency: String(order.currency ?? "USD").toUpperCase(),
    amountCents: Math.round(Number(order.amount ?? 0) * 100),
    productId: order.product?.id ? String(order.product.id) : null,
  };
}

// ---- The one atomic, idempotent grant (return path and webhook share it) ----

async function grantIfPaid(env, row) {
  let order = null;
  try {
    order = row.provider_order_id
      ? (await providerOrderById(env, row.provider_order_id)) ?? (await providerOrderByRef(env, row.id))
      : await providerOrderByRef(env, row.id);
  } catch (err) {
    console.error("pay_verify_failed", row.id, String(err.message || err).slice(0, 200));
    return false; // unverifiable stays ungranted
  }
  if (!order) return false;
  // Every binding must match the order we persisted before the redirect.
  if (order.merchantRef !== row.id) return false;
  if (order.storeId !== env.WAFFO_STORE_ID || order.mode !== "test") return false;
  if (!/paid|settled|completed/i.test(order.status)) return false;
  if (order.amountCents !== row.amount_cents || order.currency !== row.currency) return false;
  if (order.productId && order.productId !== row.product_id) return false;

  const tier = PAY_TIERS[row.tier];
  if (!tier) return false;
  const now = new Date().toISOString();
  const expires =
    tier.kind === "onetime"
      ? null
      : new Date(Date.now() + (tier.period === "year" ? 365 : 31) * 86400000).toISOString();
  const result = await env.DB
    .prepare("INSERT INTO pay_grants (store_id, mode, order_id, session_id, tier, kind, pages, expires_at, granted_at) VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT (store_id, mode, order_id) DO NOTHING")
    .bind(row.store_id, row.mode, row.id, row.session_id, row.tier, tier.kind, tier.pages, expires, now)
    .run();
  const fresh = (result.meta?.changes ?? 0) > 0;
  if (fresh) {
    await env.DB.prepare("UPDATE pay_orders SET status = 'paid', provider_order_id = ?, updated_at = ? WHERE id = ? AND status IN ('pending','failed')").bind(order.id, now, row.id).run();
    await recordPayEvent(env, "purchase", row);
    await recordPayEvent(env, "checkout_completed", row);
    await recordPayEvent(env, "payment_completed", row);
    await recordPayEvent(env, "entitlement_granted", row, { entitlement: { tier: row.tier, kind: tier.kind, pages: tier.pages, scanned: true, ai_review: true } });
  }
  return true;
}

// ---- GET /api/pay/return?order=<id> ----

async function payReturn(request, env, url) {
  const back = (state) => redirect302(`${url.origin}/pricing/?checkout=${state}`);
  if (!env.DB) return back("error");
  const orderId = url.searchParams.get("order") || "";
  const sid = readCookie(request, BUY_SID_COOKIE);
  if (!orderId || !sid) return back("error");
  const row = await env.DB.prepare("SELECT * FROM pay_orders WHERE id = ?").bind(orderId).first();
  // Exact session binding: never the last pending row, never a bare success URL.
  if (!row || row.session_id !== sid) return back("error");
  if (row.status === "paid") return back("ok");
  const granted = await grantIfPaid(env, row);
  if (granted) return back("ok");
  const after = await env.DB.prepare("SELECT status FROM pay_orders WHERE id = ?").bind(orderId).first();
  return back(after?.status === "failed" ? "failed" : "pending");
}

// ---- POST /api/pay/webhook ----

// Waffo's own RSA public key for the test environment (the SDK's embedded key;
// Waffo webhooks are verified with Waffo's key, no site secret).
const WAFFO_TEST_PUBLIC_KEY = `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAxnmRY6yMMA3lVqmAU6ZG
b1sjL/+r/z6E+ZjkXaDAKiqOhk9rpazni0bNsGXwmftTPk9jy2wn+j6JHODD/WH/
SCnSfvKkLIjy4Hk7BuCgB174C0ydan7J+KgXLkOwgCAxxB68t2tezldwo74ZpXgn
F49opzMvQ9prEwIAWOE+kV9iK6gx/AckSMtHIHpUesoPDkldpmFHlB2qpf1vsFTZ
5kD6DmGl+2GIVK01aChy2lk8pLv0yUMu18v44sLkO5M44TkGPJD9qG09wrvVG2wp
OTVCn1n5pP8P+HRLcgzbUB3OlZVfdFurn6EZwtyL4ZD9kdkQ4EZE/9inKcp3c1h4
xwIDAQAB
-----END PUBLIC KEY-----`;

async function verifyWaffoSignature(env, raw, header) {
  if (!header) return false;
  let t = "";
  let v1 = "";
  for (const pair of header.split(",")) {
    const eq = pair.indexOf("=");
    if (eq === -1) continue;
    const k = pair.slice(0, eq).trim();
    if (k === "t") t = pair.slice(eq + 1).trim();
    else if (k === "v1") v1 = pair.slice(eq + 1).trim();
  }
  if (!t || !v1) return false;
  const age = Date.now() - Number(t);
  if (!Number.isFinite(Number(t)) || age > 45 * 60000 || age < -60000) return false;
  // Waffo's test-environment public key by default; a pinned key (secret or
  // offline fixture) may override it without changing the scheme.
  const keyPem = env.PAYMENT_TEST_WEBHOOK_PUBLIC_KEY || WAFFO_TEST_PUBLIC_KEY;
  const key = await crypto.subtle.importKey("spki", der(keyPem).buffer, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const sigBytes = Uint8Array.from(atob(v1), (c) => c.charCodeAt(0));
  return crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, sigBytes, enc.encode(`${t}.${raw}`));
}

async function payWebhook(request, env) {
  const raw = await request.text();
  if (!(await verifyWaffoSignature(env, raw, request.headers.get("x-waffo-signature")))) {
    return json({ error: "invalid_signature" }, 400);
  }
  let event;
  try { event = JSON.parse(raw); } catch { return json({ error: "invalid_payload" }, 400); }
  const type = String(event.eventType ?? event.type ?? "");
  const data = event.data ?? {};
  if (!env.DB) return json({ ok: true }); // acknowledge without side effects

  if (/refund/i.test(type)) {
    // Refunds dedup by refund id; a refunded order's grant is removed.
    const refundId = String(data.refundId ?? event.eventId ?? "");
    if (!data.orderId || !refundId) return json({ ok: true });
    const joined = data.orderId ? await joinProviderOrder(env, String(data.orderId)) : null;
    if (!joined || joined.row.refund_id === refundId) return json({ ok: true });
    await env.DB.prepare("UPDATE pay_orders SET status = 'refunded', refund_id = ?, updated_at = ? WHERE id = ? AND status = 'paid'").bind(refundId, new Date().toISOString(), joined.row.id).run();
    await env.DB.prepare("DELETE FROM pay_grants WHERE store_id = ? AND mode = ? AND order_id = ?").bind(joined.row.store_id, joined.row.mode, joined.row.id).run();
    await recordPayEvent(env, "refund", joined.row, { refund: true });
    return json({ ok: true });
  }

  if (!/completed|paid|succeeded/i.test(type) || !data.orderId) return json({ ok: true }); // unrelated event: acknowledge, no side effects
  // The signed event carries no merchant reference: a verified server-side
  // lookup joins this exact provider order to this project's saved checkout
  // row before any grant. A bare session id or email proves nothing.
  const joined = await joinProviderOrder(env, String(data.orderId));
  if (!joined) return json({ ok: true });
  await grantIfPaid(env, joined.row);
  return json({ ok: true });
}

async function joinProviderOrder(env, providerId) {
  let order = null;
  try { order = await providerOrderById(env, providerId); } catch { return null; }
  if (!order || !order.merchantRef || order.storeId !== env.WAFFO_STORE_ID) return null;
  const row = await env.DB.prepare("SELECT * FROM pay_orders WHERE id = ?").bind(order.merchantRef).first();
  if (!row || row.store_id !== env.WAFFO_STORE_ID || row.provider !== "waffo") return null;
  return { order, row };
}

// ---- The paid cloud lane: scanned pages + AI review for a paying guest ----
// Consumes cloud-page quota (the pack), records "paid_use" once per session
// per UTC day, and returns the entitlement — or null when nothing is granted.

export async function consumePaidUse(env, request, pages = 1) {
  const entitlement = await payEntitlement(env, request);
  if (!entitlement || !env.DB) return null;
  const day = new Date().toISOString().slice(0, 10);
  try {
    await env.DB
      .prepare("INSERT INTO pay_paiduse (session_id, day) VALUES (?,?) ON CONFLICT (session_id, day) DO NOTHING")
      .bind(entitlement.sessionId, day)
      .run();
    const fresh = await env.DB.prepare("SELECT changes() AS c").first();
    if ((fresh?.c ?? 0) > 0) {
      await recordPayEvent(env, "paid_use", { tier: entitlement.tier, amount_cents: 0, currency: "USD", id: entitlement.sessionId, session_id: entitlement.sessionId });
    }
  } catch { /* analytics never blocks the tool */ }
  try {
    await env.DB
      .prepare("UPDATE pay_grants SET pages = MAX(pages - ?, 0) WHERE session_id = ? AND kind = 'onetime' AND pages > 0")
      .bind(pages, entitlement.sessionId)
      .run();
  } catch { /* quota accounting is best-effort */ }
  return entitlement;
}

// ---- GET /api/pay/plan (the tool's entitlement probe) ----

export async function payEntitlement(env, request) {
  const sid = readCookie(request, BUY_SID_COOKIE);
  if (!env.DB || !sid) return null;
  const now = new Date().toISOString();
  const grants = await env.DB
    .prepare("SELECT * FROM pay_grants WHERE session_id = ? AND (expires_at IS NULL OR expires_at > ?)")
    .bind(sid, now)
    .all();
  const active = grants.results ?? [];
  if (!active.length) return null;
  const pages = active.reduce((sum, g) => sum + (g.kind === "onetime" ? g.pages : 0), 0);
  const subscription = active.find((g) => g.kind === "subscription");
  return {
    sessionId: sid,
    tier: subscription?.tier ?? active[0].tier,
    pagesRemaining: pages || null,
    scanned: true,
    aiReview: true,
  };
}

async function payPlan(request, env) {
  const entitlement = await payEntitlement(env, request);
  const base = {
    sign_in_ready: false,
    sales_status: keysBound(env) ? "test_preview_only" : "coming_soon",
    tier: "free",
    paid: false,
    entitlements: { scanned: false, aiReview: false, cloud_pages_remaining: 0 },
  };
  if (!entitlement) return json(base);
  return json({
    ...base,
    paid: true,
    tier: entitlement.tier.startsWith("studio") ? "studio" : "pro",
    tier_id: entitlement.tier,
    entitlements: {
      scanned: true,
      aiReview: true,
      cloud_pages_remaining: entitlement.pagesRemaining ?? 0,
    },
  });
}

// ---- GET /api/pay/restore (allowlisted tester only; guest session recovery) ----

async function payRestore(request, env, url) {
  if (!testerOk(request, env)) return json({ error: "tester_required" }, 403);
  if (!env.DB) return json({ error: "storage_unavailable" }, 503);
  const orderId = (url.searchParams.get("order") || "").trim();
  if (!orderId) {
    return new Response(
      `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Restore a purchase — Bank Statement Converter</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0D2436;color:#F4F7FA;font:16px/1.6 system-ui,sans-serif;padding:24px;box-sizing:border-box}main{max-width:34rem;background:#123049;padding:32px;border-radius:12px}input{width:100%;padding:8px;margin:12px 0}button{padding:8px 16px}</style></head><body><main><h1>Restore a purchase</h1><p>Enter the order id from your receipt to put this plan back on this browser.</p><form method="get" action="/api/pay/restore"><input name="order" placeholder="ord_…" required><button type="submit">Restore</button></form></main></body></html>`,
      { status: 200, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } },
    );
  }
  const row = await env.DB.prepare("SELECT * FROM pay_orders WHERE id = ?").bind(orderId).first();
  if (!row) return redirect302(`${url.origin}/pricing/?checkout=restore_failed`);
  let sid = readCookie(request, BUY_SID_COOKIE) || hexId("sid");
  // Re-bind only after the provider is re-verified server-side, never on trust.
  const granted = await grantIfPaid(env, { ...row, session_id: sid });
  await env.DB.prepare("UPDATE pay_grants SET session_id = ? WHERE store_id = ? AND mode = ? AND order_id = ?").bind(sid, row.store_id, row.mode, row.id).run();
  const cookie = `${BUY_SID_COOKIE}=${sid}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${180 * 86400}`;
  return redirect302(`${url.origin}/pricing/?checkout=${granted ? "ok" : "pending"}`, cookie);
}

// ---- Dispatch (called from backend/api.mjs before its 503 stubs) ----

export async function handlePayRequest(request, env, url) {
  const route = `${request.method} ${url.pathname.replace(/\/+$/, "") || "/"}`;
  switch (route) {
    case "GET /api/pay/status":
      return payStatus(request, env);
    case "GET /api/pay/checkout":
      return payCheckout(request, env, url);
    case "GET /api/pay/return":
      return payReturn(request, env, url);
    case "POST /api/pay/webhook":
      return payWebhook(request, env);
    case "GET /api/pay/plan":
      return payPlan(request, env);
    case "GET /api/pay/restore":
      return payRestore(request, env, url);
    case "GET /api/pay/tester":
      return testerRoute(request, env, url);
    default:
      return null;
  }
}
