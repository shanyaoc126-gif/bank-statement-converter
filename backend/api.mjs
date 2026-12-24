// The site's Worker backend. worker.mjs mounts handleApiRequest() before the
// static assets, so every /api/* path the plan's backend contract declares
// answers here and never falls through to the 404 page.
//
// This site launches free-first: the owner's Google sign-in and payment
// platform are not connected yet. The auth and payment routes answer their
// contract's not-connected states (and no page links into /api/auth or
// /api/pay), while the code is wired so each route turns itself on as soon
// as its keys are put on the Worker.

const JSON_HDRS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };

import { handlePayRequest, payEntitlement, consumePaidUse } from "./pay-waffo.mjs";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HDRS });
}

function redirect(location, ...cookies) {
  const headers = { location };
  if (cookies.length) headers["set-cookie"] = cookies.join(", ");
  return new Response(null, { status: 302, headers });
}

function errorPage(status, title, message) {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${title} — Bank Statement Converter</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0D2436;color:#F4F7FA;font:16px/1.6 system-ui,sans-serif;padding:24px;box-sizing:border-box}main{max-width:34rem;background:#123049;padding:32px;border-radius:12px}h1{margin:0 0 12px;font-size:1.4rem}a{color:#E8A93C}</style></head><body><main><h1>${title}</h1><p>${message}</p><p><a href="/">Back to Bank Statement Converter</a></p></main></body></html>`;
  return new Response(html, { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}

function wantsHtml(request) {
  return (request.headers.get("accept") || "").includes("text/html");
}

const hexId = (prefix) =>
  prefix + "_" + [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, "0")).join("");

const SESSION_COOKIE = "bss_session";
const OAUTH_STATE_COOKIE = "bss_oauth_state";

function readCookie(request, name) {
  const match = (request.headers.get("cookie") || "").match(new RegExp(`(?:^|;\\s*)${name}=([A-Za-z0-9_-]+)`));
  return match ? match[1] : null;
}

// ---- Sessions / accounts ----

async function sessionAccount(env, request) {
  if (!env.DB) return null;
  const id = readCookie(request, SESSION_COOKIE);
  if (!id) return null;
  const row = await env.DB
    .prepare("SELECT s.expires_at, a.id AS account_id, a.email, a.name FROM sessions s JOIN accounts a ON a.id = s.account_id WHERE s.id = ?")
    .bind(id)
    .first();
  if (!row || row.expires_at < new Date().toISOString()) return null;
  return { id: row.account_id, email: row.email, name: row.name };
}

async function ensureAccount(env, email, name) {
  const existing = await env.DB.prepare("SELECT id FROM accounts WHERE email = ?").bind(email).first();
  if (existing) return existing.id;
  const id = hexId("acc");
  await env.DB.prepare("INSERT INTO accounts (id, email, name, created_at) VALUES (?,?,?,?)")
    .bind(id, email, name || null, new Date().toISOString())
    .run();
  return id;
}

// ---- Google sign-in (on as soon as GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET are set) ----

function googleStart(env, url) {
  const back = url.origin + "/?sign_in=google_auth_not_configured";
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) return redirect(back);
  const state = hexId("st").slice(3);
  const auth = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  auth.searchParams.set("client_id", env.GOOGLE_CLIENT_ID);
  auth.searchParams.set("redirect_uri", url.origin + "/api/auth/google/callback");
  auth.searchParams.set("response_type", "code");
  auth.searchParams.set("scope", "openid email profile");
  auth.searchParams.set("state", state);
  return redirect(auth.toString(), `${OAUTH_STATE_COOKIE}=${state}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=600`);
}

async function googleCallback(request, env, url) {
  const fail = url.origin + "/?sign_in=google_auth_not_configured";
  const clearState = `${OAUTH_STATE_COOKIE}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`;
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET || !env.DB) return redirect(fail, clearState);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  if (!code || !state || state !== readCookie(request, OAUTH_STATE_COOKIE)) return redirect(fail, clearState);
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: url.origin + "/api/auth/google/callback",
      grant_type: "authorization_code",
    }),
  });
  if (!tokenRes.ok) return redirect(fail, clearState);
  const tokens = await tokenRes.json();
  const infoRes = await fetch("https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(tokens.id_token || ""));
  if (!infoRes.ok) return redirect(fail, clearState);
  const info = await infoRes.json();
  if (info.aud !== env.GOOGLE_CLIENT_ID || !info.email) return redirect(fail, clearState);
  const accountId = await ensureAccount(env, info.email, info.name);
  const sessionId = hexId("s");
  await env.DB.prepare("INSERT INTO sessions (id, account_id, created_at, expires_at) VALUES (?,?,?,?)")
    .bind(sessionId, accountId, new Date().toISOString(), new Date(Date.now() + 30 * 86400000).toISOString())
    .run();
  return redirect(url.origin + "/?sign_in=ok", clearState, `${SESSION_COOKIE}=${sessionId}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${30 * 86400}`);
}

// ---- Paid cloud lane for scanned statements (contract: /api/convert/scanned) ----

const MAX_SCANNED_BYTES = 10 * 1024 * 1024;

async function convertScanned(request, env) {
  // Paid lane: an active paid entitlement (subscription or one-off pages) unlocks
  // scanned/AI conversion without sign-in; otherwise the signed-in account path applies.
  const entitlement = await payEntitlement(env, request);
  const account = entitlement ? null : await sessionAccount(env, request);
  if (!entitlement && !account) return json({ error: "auth_required" }, 401);
  if (!env.OPENROUTER_API_KEY) return json({ error: "openrouter_not_connected" }, 503);
  let form;
  try {
    form = await request.formData();
  } catch {
    return json({ error: "bad_request" }, 400);
  }
  const file = form.get("file");
  const pages = Number(form.get("pages") || 0);
  if (!Number.isInteger(pages) || pages < 1 || pages > 300) return json({ error: "invalid_pages" }, 422);
  if (!(file instanceof File)) return json({ error: "file_required" }, 422);
  if (file.size > MAX_SCANNED_BYTES) return json({ error: "file_too_large" }, 413);
  const head = String.fromCharCode(...new Uint8Array(await file.slice(0, 4).arrayBuffer()));
  if (head !== "%PDF") return json({ error: "not_a_scanned_pdf" }, 422);
  const period = new Date().toISOString().slice(0, 7);
  let pagesRemaining = null;
  if (entitlement) {
    pagesRemaining = entitlement.pagesRemaining;
    if (pagesRemaining !== null && pagesRemaining < pages) {
      return json({ error: "page_allowance_exhausted", pages_remaining: pagesRemaining, tier: entitlement.tier }, 402);
    }
  } else {
    const allowance = await env.DB.prepare("SELECT pages_used, pages_limit FROM usage_allowances WHERE account_id = ? AND period = ?").bind(account.id, period).first();
    if (!allowance || allowance.pages_used + pages > allowance.pages_limit) {
      return json({ error: "page_allowance_exhausted", pages_used: allowance?.pages_used ?? 0, pages_limit: allowance?.pages_limit ?? 0 }, 402);
    }
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  const model = "z-ai/glm-5.4";
  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: { authorization: `Bearer ${env.OPENROUTER_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: "Extract the transaction tables from these bank statement pages. Answer only with JSON: {\"transactions\":[{\"date\":\"...\",\"description\":\"...\",\"reference\":\"...\",\"money_in\":number|null,\"money_out\":number|null,\"balance\":number|null}]}. Keep the statement's own column order and dates exactly as printed." },
        { role: "user", content: [{ type: "file", file: { filename: file.name || "statement.pdf", file_data: `data:application/pdf;base64,${btoa(binary)}` } }] },
      ],
    }),
  });
  if (!res.ok) return json({ error: "cloud_lane_failed", status: res.status }, 502);
  const payload = await res.json();
  let transactions = [];
  try {
    const text = payload?.choices?.[0]?.message?.content ?? "";
    transactions = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)).transactions ?? [];
  } catch {
    return json({ error: "cloud_lane_failed" }, 502);
  }
  if (entitlement) {
    await consumePaidUse(env, request, pages);
    return json({ pages, transactions, paid: true, tier: entitlement.tier });
  }
  await env.DB.prepare("UPDATE usage_allowances SET pages_used = pages_used + ? WHERE account_id = ? AND period = ?").bind(pages, account.id, period).run();
  return json({ pages, transactions });
}

// ---- Plans (read-only probe; every tier's entitlements from the pricing contract) ----

const PLANS = [
  { id: "free", name: "Free", price_usd: 0, billing_period: "forever", cloud_pages_per_month: 0, max_file_pages: 100, batch_size: 1, scanned_lane: false, status: "active" },
  { id: "pro", name: "Pro", price_usd: 9, billing_period: "month", cloud_pages_per_month: 200, max_file_pages: 300, batch_size: 10, scanned_lane: true, status: "coming_soon" },
  { id: "pro-annual", name: "Pro (annual)", price_usd: 90, billing_period: "year", annual_of: "pro", cloud_pages_per_month: 200, max_file_pages: 300, batch_size: 10, scanned_lane: true, status: "coming_soon" },
  { id: "studio", name: "Studio", price_usd: 29, billing_period: "month", cloud_pages_per_month: 800, max_file_pages: 300, batch_size: 100, scanned_lane: true, status: "coming_soon" },
  { id: "studio-annual", name: "Studio (annual)", price_usd: 290, billing_period: "year", annual_of: "studio", cloud_pages_per_month: 800, max_file_pages: 300, batch_size: 100, scanned_lane: true, status: "coming_soon" },
  { id: "pack-150", name: "150-page pack", price_usd: 12.99, billing_period: "one_time", cloud_pages: 150, expiry: "never", scanned_lane: true, status: "coming_soon" },
];

async function payPlan(request, env) {
  const account = await sessionAccount(env, request);
  let tier = "free";
  let cloudPagesRemaining = 0;
  let cloudPagesLimit = 0;
  if (account && env.DB) {
    const period = new Date().toISOString().slice(0, 7);
    const allowance = await env.DB.prepare("SELECT pages_used, pages_limit FROM usage_allowances WHERE account_id = ? AND period = ?").bind(account.id, period).first();
    if (allowance) {
      tier = "pro";
      cloudPagesLimit = allowance.pages_limit;
      cloudPagesRemaining = Math.max(0, allowance.pages_limit - allowance.pages_used);
    }
  }
  return json({ tier, cloud_pages_remaining: cloudPagesRemaining, cloud_pages_limit: cloudPagesLimit, upgrade_path: "/pricing/", sign_in_ready: false, sales_status: "coming_soon", plans: PLANS });
}

// ---- Checkout / portal / return / webhook (503 until the payment keys are on the Worker) ----

function checkout(request) {
  if (wantsHtml(request)) return errorPage(503, "Checkout is not open yet", "Paid plans for the cloud lane are still in preparation. Free conversion — upload, edit, check and export — stays free, with nothing to buy today.");
  return json({ error: "checkout_not_connected" }, 503);
}

function billingReturn(request) {
  if (wantsHtml(request)) return errorPage(503, "No payment to return to", "Checkout has not opened yet, so there is no purchase to confirm. Free conversion needs no account and nothing to buy.");
  return json({ error: "checkout_not_connected" }, 503);
}

function portal(request) {
  if (wantsHtml(request)) return errorPage(503, "Billing portal is not open yet", "When paid plans open, this portal shows your plan, invoices and the cancel button. Today every conversion is free and needs no account.");
  return json({ error: "portal_not_connected" }, 503);
}

// ---- Contact (POST /api/_site/contact, D1: shipsite_contact_messages) ----

const contactHits = new Map(); // ip -> recent timestamps

async function contact(request, env) {
  // Rate-limit per visitor: 10 messages per hour per IP, in-isolate.
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  const now = Date.now();
  const hits = (contactHits.get(ip) || []).filter((t) => now - t < 3600000);
  if (hits.length >= 10) return json({ error: "rate_limited" }, 429);
  hits.push(now);
  contactHits.set(ip, hits);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid" }, 400);
  }
  const email = String(body.email || "").trim();
  const message = String(body.message || "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 2) return json({ error: "invalid" }, 400);
  await env.DB.prepare("INSERT INTO shipsite_contact_messages (id, path, payload, created_at) VALUES (?,?,?,?)")
    .bind(hexId("msg"), String(body.path || "/contact/").slice(0, 300), JSON.stringify({ name: String(body.name || "").slice(0, 200), email: email.slice(0, 320), message: message.slice(0, 10000) }), new Date().toISOString())
    .run();
  return json({ ok: true, stored: true });
}

// ---- Events (POST /api/_site/events, D1: shipsite_events) ----

const WORKER_ONLY_EVENTS = new Set(["checkout_started", "purchase", "refund", "checkout_completed", "payment_completed", "entitlement_granted", "paid_use"]);
const EVENT_NAME = /^[a-z0-9][a-z0-9_.-]{0,39}$/i;

async function events(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid" }, 400);
  }
  const name = String(body.name || "");
  if (!EVENT_NAME.test(name)) return json({ error: "invalid" }, 400);
  if (WORKER_ONLY_EVENTS.has(name)) return json({ error: "worker_only" }, 400);
  const props = body.props && typeof body.props === "object" ? { ...body.props } : {};
  if (request.headers.get("x-shipsite-probe") === "1" || request.headers.get("x-shipsite-qa-visit") === "1") props.probe = 1;
  // Aggregate mode (no consented sid): keep no identifiers of any kind.
  const sid = typeof body.sid === "string" && body.sid ? body.sid.slice(0, 64) : null;
  if (!sid) {
    delete props.attempt_id;
    for (const key of Object.keys(props)) if (/checkout|session|account|email|order/i.test(key)) delete props[key];
  }
  await env.DB.prepare("INSERT INTO shipsite_events (id, name, path, props, sid, created_at) VALUES (?,?,?,?,?,?)")
    .bind(hexId("evs"), name, String(body.path || "/").slice(0, 300), JSON.stringify(props), sid, new Date().toISOString())
    .run();
  return json({ ok: true });
}

// ---- Dispatch ----

export async function handleApiRequest(request, env) {
  const url = new URL(request.url);
  if (!url.pathname.startsWith("/api/")) return null;
  // The paid checkout lane (status, tester, checkout, return, webhook, plan)
  // answers before the legacy sign-in-era stubs below it.
  const pay = await handlePayRequest(request, env, url);
  if (pay) return pay;
  const route = `${request.method} ${url.pathname.replace(/\/+$/, "") || "/"}`;
  try {
    switch (route) {
      case "POST /api/convert/scanned":
        return await convertScanned(request, env);
      case "GET /api/pay/plan":
        return await payPlan(request, env);
      case "GET /api/pay/checkout":
        return checkout(request);
      case "GET /api/pay/return":
        return billingReturn(request);
      case "GET /api/pay/portal":
        return portal(request);
      case "POST /api/pay/webhook":
        return json({ error: "webhook_not_connected" }, 503);
      case "GET /api/auth/config":
        return json({ sign_in_ready: Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) });
      case "GET /api/auth/google/start":
        return googleStart(env, url);
      case "GET /api/auth/google/callback":
        return await googleCallback(request, env, url);
      case "POST /api/_site/contact":
        return await contact(request, env);
      case "POST /api/_site/events":
        return await events(request, env);
    }
    if (wantsHtml(request)) return errorPage(404, "Page not found", "That backend address does not exist. Every converter feature lives on the site itself — nothing here needs an account.");
    return json({ error: "not_found" }, 404);
  } catch (err) {
    console.error("api error", route, err);
    return json({ error: "internal_error" }, 500);
  }
}
