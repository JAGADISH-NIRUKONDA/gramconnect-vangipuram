-- PR095: Service request database model (PostgreSQL)

CREATE SEQUENCE IF NOT EXISTS service_request_number_seq START 1;

CREATE TABLE IF NOT EXISTS service_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_number VARCHAR(32) NOT NULL UNIQUE,
  citizen_id UUID NOT NULL,
  category VARCHAR(32) NOT NULL DEFAULT 'OTHER'
    CHECK (category IN (
      'WATER_CONNECTION', 'CERTIFICATE_ASSISTANCE', 'RESIDENCE_VERIFICATION',
      'PROPERTY_TAX', 'NEW_STREETLIGHT', 'BUILDING_PERMISSION',
      'SANITATION_SERVICE', 'OTHER'
    )),
  title VARCHAR(160) NOT NULL,
  description TEXT NOT NULL,
  ward_number SMALLINT NOT NULL CHECK (ward_number >= 1),
  status VARCHAR(24) NOT NULL DEFAULT 'SUBMITTED'
    CHECK (status IN (
      'SUBMITTED', 'UNDER_REVIEW', 'INFO_REQUESTED', 'APPROVED',
      'IN_PROGRESS', 'COMPLETED', 'REJECTED', 'CANCELLED'
    )),
  assigned_staff_id UUID,
  reviewer_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_service_requests_citizen_id ON service_requests (citizen_id);
CREATE INDEX IF NOT EXISTS idx_service_requests_status ON service_requests (status);
CREATE INDEX IF NOT EXISTS idx_service_requests_category ON service_requests (category);
CREATE INDEX IF NOT EXISTS idx_service_requests_assigned_staff ON service_requests (assigned_staff_id);
CREATE INDEX IF NOT EXISTS idx_service_requests_created_at ON service_requests (created_at DESC);

-- PR100: Additional information requests
CREATE TABLE IF NOT EXISTS service_info_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_request_id UUID NOT NULL REFERENCES service_requests(id) ON DELETE CASCADE,
  requested_by UUID NOT NULL,
  message TEXT NOT NULL,
  response TEXT,
  attachment_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
  responded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_service_info_requests_service_id
  ON service_info_requests (service_request_id, created_at ASC);

-- PR102: Service request status history
CREATE TABLE IF NOT EXISTS service_request_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_request_id UUID NOT NULL REFERENCES service_requests(id) ON DELETE CASCADE,
  from_status VARCHAR(24),
  to_status VARCHAR(24) NOT NULL,
  actor_id UUID NOT NULL,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_service_status_history_request_id
  ON service_request_status_history (service_request_id, created_at ASC);
