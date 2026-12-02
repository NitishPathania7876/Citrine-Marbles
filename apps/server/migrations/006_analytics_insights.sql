-- 006_analytics_insights.sql — consent-based first-party traffic and conversion analytics.
CREATE TABLE IF NOT EXISTS analytics_visitors (
  id TEXT PRIMARY KEY NOT NULL,
  first_seen_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  first_country TEXT NOT NULL DEFAULT 'Unknown',
  first_region TEXT NOT NULL DEFAULT 'Unknown',
  last_country TEXT NOT NULL DEFAULT 'Unknown',
  last_region TEXT NOT NULL DEFAULT 'Unknown',
  first_device TEXT NOT NULL DEFAULT 'other',
  last_device TEXT NOT NULL DEFAULT 'other',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_analytics_visitors_first_seen
ON analytics_visitors(first_seen_at);
CREATE INDEX IF NOT EXISTS idx_analytics_visitors_last_seen
ON analytics_visitors(last_seen_at);

CREATE TABLE IF NOT EXISTS analytics_sessions (
  id TEXT PRIMARY KEY NOT NULL,
  visitor_id TEXT NOT NULL REFERENCES analytics_visitors(id) ON DELETE CASCADE,
  started_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  entry_path TEXT NOT NULL,
  exit_path TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'Unknown',
  region TEXT NOT NULL DEFAULT 'Unknown',
  device_type TEXT NOT NULL DEFAULT 'other',
  referrer_host TEXT NOT NULL DEFAULT '',
  campaign_source TEXT NOT NULL DEFAULT '',
  campaign_medium TEXT NOT NULL DEFAULT '',
  campaign_name TEXT NOT NULL DEFAULT '',
  page_view_count INTEGER NOT NULL DEFAULT 0,
  consent_version TEXT NOT NULL DEFAULT '1'
);

CREATE INDEX IF NOT EXISTS idx_analytics_sessions_visitor
ON analytics_sessions(visitor_id);
CREATE INDEX IF NOT EXISTS idx_analytics_sessions_started
ON analytics_sessions(started_at);
CREATE INDEX IF NOT EXISTS idx_analytics_sessions_last_seen
ON analytics_sessions(last_seen_at);
CREATE INDEX IF NOT EXISTS idx_analytics_sessions_country_region
ON analytics_sessions(country, region);

CREATE TABLE IF NOT EXISTS analytics_events (
  id TEXT PRIMARY KEY NOT NULL,
  visitor_id TEXT NOT NULL REFERENCES analytics_visitors(id) ON DELETE CASCADE,
  session_id TEXT NOT NULL REFERENCES analytics_sessions(id) ON DELETE CASCADE,
  event_name TEXT NOT NULL CHECK(event_name IN ('page_view', 'product_view', 'add_to_cart', 'checkout_started', 'order_submitted')),
  occurred_at TEXT NOT NULL,
  path TEXT NOT NULL,
  page_title TEXT NOT NULL DEFAULT '',
  country TEXT NOT NULL DEFAULT 'Unknown',
  region TEXT NOT NULL DEFAULT 'Unknown',
  device_type TEXT NOT NULL DEFAULT 'other',
  referrer_host TEXT NOT NULL DEFAULT '',
  campaign_source TEXT NOT NULL DEFAULT '',
  campaign_medium TEXT NOT NULL DEFAULT '',
  campaign_name TEXT NOT NULL DEFAULT '',
  product_id TEXT NOT NULL DEFAULT '',
  variant_id TEXT NOT NULL DEFAULT '',
  sku TEXT NOT NULL DEFAULT '',
  order_id TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_analytics_events_time
ON analytics_events(occurred_at);
CREATE INDEX IF NOT EXISTS idx_analytics_events_name_time
ON analytics_events(event_name, occurred_at);
CREATE INDEX IF NOT EXISTS idx_analytics_events_path_time
ON analytics_events(path, occurred_at);
CREATE INDEX IF NOT EXISTS idx_analytics_events_session_time
ON analytics_events(session_id, occurred_at);
CREATE INDEX IF NOT EXISTS idx_analytics_events_country_region
ON analytics_events(country, region);
CREATE INDEX IF NOT EXISTS idx_analytics_events_product_sku
ON analytics_events(product_id, sku);

CREATE TABLE IF NOT EXISTS analytics_daily_totals (
  id TEXT PRIMARY KEY NOT NULL,
  day TEXT NOT NULL,
  event_name TEXT NOT NULL,
  path TEXT NOT NULL DEFAULT '',
  country TEXT NOT NULL DEFAULT 'Unknown',
  region TEXT NOT NULL DEFAULT 'Unknown',
  device_type TEXT NOT NULL DEFAULT 'other',
  referrer_host TEXT NOT NULL DEFAULT '',
  campaign_source TEXT NOT NULL DEFAULT '',
  campaign_medium TEXT NOT NULL DEFAULT '',
  campaign_name TEXT NOT NULL DEFAULT '',
  product_id TEXT NOT NULL DEFAULT '',
  variant_id TEXT NOT NULL DEFAULT '',
  sku TEXT NOT NULL DEFAULT '',
  event_count INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_analytics_daily_day_event
ON analytics_daily_totals(day, event_name);
CREATE INDEX IF NOT EXISTS idx_analytics_daily_product_sku
ON analytics_daily_totals(product_id, sku);

INSERT INTO site_settings(key, value, updated_at)
VALUES
  ('analytics_enabled', 'true', CURRENT_TIMESTAMP),
  ('analytics_consent_title', 'Your privacy choices', CURRENT_TIMESTAMP),
  ('analytics_consent_body', 'With your permission, Stoneplatter uses first-party analytics to understand visits, popular pages and shopping steps. We do not store your raw IP address or send form content into analytics.', CURRENT_TIMESTAMP),
  ('analytics_retention_months', '13', CURRENT_TIMESTAMP)
ON CONFLICT(key) DO NOTHING;
