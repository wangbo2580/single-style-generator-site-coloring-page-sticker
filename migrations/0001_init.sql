-- 0001_init: the backend contract's own tables, verbatim.
CREATE TABLE users (id TEXT PRIMARY KEY, google_sub TEXT UNIQUE NOT NULL, email TEXT NOT NULL, created_at INTEGER NOT NULL);
CREATE TABLE sessions (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), expires_at INTEGER NOT NULL);
CREATE TABLE subscriptions_orders (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), plan_id TEXT NOT NULL, status TEXT NOT NULL, provider TEXT NOT NULL DEFAULT 'creem', provider_order_id TEXT, period_start INTEGER, period_end INTEGER);
CREATE INDEX idx_sub_user ON subscriptions_orders(user_id);
CREATE TABLE usage_counts (user_id TEXT NOT NULL, period TEXT NOT NULL, ai_generations_used INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (user_id, period));
CREATE TABLE shipsite_contact_messages (id INTEGER PRIMARY KEY AUTOINCREMENT, topic TEXT NOT NULL, email TEXT NOT NULL, message TEXT NOT NULL, ip_hash TEXT, created_at INTEGER NOT NULL, resolved INTEGER NOT NULL DEFAULT 0);
