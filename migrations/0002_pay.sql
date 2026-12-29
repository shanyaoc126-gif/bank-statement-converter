-- Paid checkout (Waffo test mode on the preview): opaque guest orders and the
-- atomic, idempotent entitlement grant. The grant's primary key
-- (store_id, mode, order_id) is shared by the return path and the signed
-- webhook, so a duplicate callback can never double-grant. The legacy
-- `orders` table (0001) stays for the sign-in era; guest test orders live here.
-- All times are UTC ISO strings.

CREATE TABLE IF NOT EXISTS pay_orders (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  project_id TEXT NOT NULL,
  store_id TEXT NOT NULL,
  tier TEXT NOT NULL,
  kind TEXT NOT NULL,
  period TEXT NOT NULL,
  product_id TEXT NOT NULL,
  amount_cents INTEGER NOT NULL,
  currency TEXT NOT NULL,
  mode TEXT NOT NULL DEFAULT 'test',
  provider TEXT NOT NULL DEFAULT 'waffo',
  status TEXT NOT NULL DEFAULT 'pending',
  provider_order_id TEXT,
  refund_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_pay_orders_session ON pay_orders(session_id);

CREATE TABLE IF NOT EXISTS pay_grants (
  store_id TEXT NOT NULL,
  mode TEXT NOT NULL,
  order_id TEXT NOT NULL,
  session_id TEXT NOT NULL,
  tier TEXT NOT NULL,
  kind TEXT NOT NULL,
  pages INTEGER NOT NULL,
  expires_at TEXT,
  granted_at TEXT NOT NULL,
  PRIMARY KEY (store_id, mode, order_id)
);

CREATE INDEX IF NOT EXISTS idx_pay_grants_session ON pay_grants(session_id);

-- "Paid use" funnel event: one row per guest session per UTC day, so the
-- first real use of a paid entitlement (scanned pages, AI review) is
-- reported once without spamming the analytics table.
CREATE TABLE IF NOT EXISTS pay_paiduse (
  session_id TEXT NOT NULL,
  day TEXT NOT NULL,
  PRIMARY KEY (session_id, day)
);
