-- 0002_runtime: columns the Creem flow stores on an order, plus the runtime
-- tables (webhook idempotency, rate limiting, the site's own event line).
ALTER TABLE subscriptions_orders ADD COLUMN checkout_url TEXT;
ALTER TABLE subscriptions_orders ADD COLUMN provider_checkout_id TEXT;
ALTER TABLE subscriptions_orders ADD COLUMN provider_customer_id TEXT;
ALTER TABLE subscriptions_orders ADD COLUMN provider_subscription_id TEXT;
ALTER TABLE subscriptions_orders ADD COLUMN amount_usd REAL;
ALTER TABLE subscriptions_orders ADD COLUMN created_at INTEGER;
ALTER TABLE subscriptions_orders ADD COLUMN updated_at INTEGER;
CREATE TABLE shipsite_webhook_events (event_id TEXT PRIMARY KEY, received_at INTEGER NOT NULL);
CREATE TABLE shipsite_rate_limits (scope_key TEXT NOT NULL, bucket INTEGER NOT NULL, count INTEGER NOT NULL, PRIMARY KEY (scope_key, bucket));
CREATE TABLE shipsite_events (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, props_json TEXT, path TEXT, created_at INTEGER NOT NULL);
