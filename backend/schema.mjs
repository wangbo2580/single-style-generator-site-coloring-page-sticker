// The complete schema, stated idempotently.
//
// migrations/ records how a database reached this state over time; ensureSchema
// brings any fresh environment (a local dev database, a newly bound D1) up to
// the same final state before the first DB route answers, so no route ever
// fails on a missing table. One memoized pass per isolate; every statement is
// IF NOT EXISTS, so an already-migrated database is untouched.

const STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    google_sub TEXT UNIQUE NOT NULL,
    email TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    expires_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS subscriptions_orders (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    plan_id TEXT NOT NULL,
    status TEXT NOT NULL,
    provider TEXT NOT NULL DEFAULT 'creem',
    provider_order_id TEXT,
    period_start INTEGER,
    period_end INTEGER,
    checkout_url TEXT,
    provider_checkout_id TEXT,
    provider_customer_id TEXT,
    provider_subscription_id TEXT,
    amount_usd REAL,
    created_at INTEGER,
    updated_at INTEGER
  )`,
  `CREATE INDEX IF NOT EXISTS idx_sub_user ON subscriptions_orders(user_id)`,
  `CREATE TABLE IF NOT EXISTS usage_counts (
    user_id TEXT NOT NULL,
    period TEXT NOT NULL,
    ai_generations_used INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, period)
  )`,
  // The metered cloud route's own counter (backend contract data store):
  // per-account billing-period pages, read by /api/generate/text and
  // GET /api/pay/plan.
  `CREATE TABLE IF NOT EXISTS generation_usage (
    account_id TEXT NOT NULL,
    period TEXT NOT NULL,
    pages_used INTEGER NOT NULL DEFAULT 0,
    last_generated_at TEXT,
    PRIMARY KEY (account_id, period)
  )`,
  `CREATE INDEX IF NOT EXISTS idx_generation_usage_period ON generation_usage (account_id, period)`,
  `CREATE TABLE IF NOT EXISTS shipsite_contact_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    topic TEXT NOT NULL,
    email TEXT NOT NULL,
    message TEXT NOT NULL,
    ip_hash TEXT,
    created_at INTEGER NOT NULL,
    resolved INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS shipsite_webhook_events (
    event_id TEXT PRIMARY KEY,
    received_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS shipsite_rate_limits (
    scope_key TEXT NOT NULL,
    bucket INTEGER NOT NULL,
    count INTEGER NOT NULL,
    PRIMARY KEY (scope_key, bucket)
  )`,
  `CREATE TABLE IF NOT EXISTS shipsite_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    props_json TEXT,
    path TEXT,
    created_at INTEGER NOT NULL
  )`,
];

const passes = new WeakMap();

/** Bring this database up to the schema above, once per isolate. */
export function ensureSchema(db) {
  if (!db) return Promise.resolve();
  const seen = passes.get(db);
  if (seen) return seen;
  const pass = db
    .batch(STATEMENTS.map((sql) => db.prepare(sql)))
    .catch((err) => {
      // A failed bootstrap would fail every DB route identically; forget the
      // memo so a transient D1 hiccup retries on the next request instead of
      // poisoning this isolate for good.
      passes.delete(db);
      throw err;
    });
  passes.set(db, pass);
  return pass;
}
