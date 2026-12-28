-- PR081: Complaint database model (PostgreSQL)

CREATE SEQUENCE IF NOT EXISTS complaint_number_seq START 1;

CREATE TABLE IF NOT EXISTS complaints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_number VARCHAR(32) NOT NULL UNIQUE,
  title VARCHAR(160) NOT NULL,
  description TEXT NOT NULL,
  category VARCHAR(32) NOT NULL DEFAULT 'OTHER'
    CHECK (category IN ('WATER_SUPPLY', 'SANITATION', 'STREETLIGHTS', 'ROADS', 'DRAINAGE', 'ELECTRICITY', 'PUBLIC_PROPERTY', 'OTHER')),
  ward_number SMALLINT NOT NULL CHECK (ward_number >= 1),
  location VARCHAR(255),
  citizen_id UUID NOT NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'OPEN'
    CHECK (status IN ('OPEN', 'ASSIGNED', 'IN_PROGRESS', 'ESCALATED', 'RESOLVED', 'CLOSED', 'REJECTED')),
  priority VARCHAR(16) NOT NULL DEFAULT 'MEDIUM'
    CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_complaints_citizen_id ON complaints (citizen_id);
CREATE INDEX IF NOT EXISTS idx_complaints_ward_status ON complaints (ward_number, status);
CREATE INDEX IF NOT EXISTS idx_complaints_created_at ON complaints (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_complaints_category ON complaints (category);
CREATE UNIQUE INDEX IF NOT EXISTS idx_complaints_number ON complaints (complaint_number);
