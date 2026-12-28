-- PR104: Notice database model (PostgreSQL)

CREATE TABLE IF NOT EXISTS notices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(200) NOT NULL,
  body TEXT NOT NULL,
  title_te VARCHAR(240),
  body_te TEXT,
  category VARCHAR(32) NOT NULL DEFAULT 'GENERAL'
    CHECK (category IN (
      'GRAM_SABHA', 'WATER_SUPPLY', 'HEALTH', 'TAX_DEADLINE',
      'POWER_OUTAGE', 'SCHEME_UPDATE', 'EMERGENCY', 'GENERAL'
    )),
  status VARCHAR(16) NOT NULL DEFAULT 'DRAFT'
    CHECK (status IN ('DRAFT', 'PUBLISHED', 'EXPIRED', 'ARCHIVED')),
  ward_numbers SMALLINT[] NOT NULL DEFAULT '{}',
  created_by UUID NOT NULL,
  published_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notices_status ON notices (status);
CREATE INDEX IF NOT EXISTS idx_notices_category ON notices (category);
CREATE INDEX IF NOT EXISTS idx_notices_expires_at ON notices (expires_at);
CREATE INDEX IF NOT EXISTS idx_notices_created_at ON notices (created_at DESC);
