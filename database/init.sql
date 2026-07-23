CREATE TABLE IF NOT EXISTS subscriptions (
    subscription_id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    state TEXT,
    tenant_id TEXT,
    last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS resource_groups (
    resource_group_id TEXT PRIMARY KEY,
    subscription_id TEXT NOT NULL REFERENCES subscriptions(subscription_id),
    name TEXT NOT NULL,
    location TEXT,
    tags JSONB NOT NULL DEFAULT '{}'::jsonb,
    last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS azure_resources (
    resource_id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    resource_type TEXT NOT NULL,
    subscription_id TEXT NOT NULL REFERENCES subscriptions(subscription_id),
    resource_group TEXT,
    location TEXT,
    kind TEXT,
    sku JSONB NOT NULL DEFAULT '{}'::jsonb,
    tags JSONB NOT NULL DEFAULT '{}'::jsonb,
    properties JSONB NOT NULL DEFAULT '{}'::jsonb,
    first_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS scan_runs (
    scan_id BIGSERIAL PRIMARY KEY,
    started_at TIMESTAMPTZ NOT NULL,
    completed_at TIMESTAMPTZ,
    status TEXT NOT NULL,
    subscriptions_scanned INTEGER NOT NULL DEFAULT 0,
    resources_collected INTEGER NOT NULL DEFAULT 0,
    message TEXT
);

CREATE INDEX IF NOT EXISTS idx_resource_subscription
ON azure_resources(subscription_id);

CREATE INDEX IF NOT EXISTS idx_resource_type
ON azure_resources(resource_type);

CREATE INDEX IF NOT EXISTS idx_resource_group
ON azure_resources(resource_group);

CREATE INDEX IF NOT EXISTS idx_resource_tags
ON azure_resources USING GIN(tags);
