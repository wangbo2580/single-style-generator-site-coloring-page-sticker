-- 0003_generation_usage: the metered cloud route's per-account billing-period
-- page count (backend contract data store `generation_usage`). Read and
-- written by POST /api/generate/text and GET /api/pay/plan.
CREATE TABLE IF NOT EXISTS generation_usage (account_id TEXT NOT NULL, period TEXT NOT NULL, pages_used INTEGER NOT NULL DEFAULT 0, last_generated_at TEXT, PRIMARY KEY (account_id, period));
CREATE INDEX IF NOT EXISTS idx_generation_usage_period ON generation_usage (account_id, period);
