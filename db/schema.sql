-- TestAssess — claims table (PostgreSQL)
-- Applied automatically by the postgres container on first boot via
-- infra/docker-compose.yml's init-scripts mount. For non-Docker environments,
-- run this manually against the target database.

CREATE TABLE IF NOT EXISTS claims (
    id                SERIAL PRIMARY KEY,
    claim_id          VARCHAR(32) UNIQUE NOT NULL,
    original_name     TEXT NOT NULL,
    stored_path       TEXT NOT NULL,
    mime_type         TEXT NOT NULL,
    pages             INTEGER NOT NULL DEFAULT 1,

    extracted_text    TEXT,
    fields            JSONB NOT NULL DEFAULT '{}'::jsonb,
    confirmed_fields  JSONB,

    status            VARCHAR(24) NOT NULL DEFAULT 'draft'
                        CHECK (status IN ('draft', 'extracted', 'extraction_failed', 'submitted')),
    extraction_error  TEXT,

    uploaded_by       VARCHAR(120),
    confirmed_by      VARCHAR(120),
    confirmed_at      TIMESTAMPTZ,

    created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_claims_status ON claims (status);
CREATE INDEX IF NOT EXISTS idx_claims_created_at ON claims (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_claims_policy_number ON claims ((fields ->> 'policyNumber'));

-- Keep updated_at accurate without relying on every call site remembering to set it.
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_claims_updated_at ON claims;
CREATE TRIGGER trg_claims_updated_at
    BEFORE UPDATE ON claims
    FOR EACH ROW
    EXECUTE FUNCTION set_updated_at();
