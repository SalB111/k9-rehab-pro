-- Application JWT authentication is enforced by the backend. The service role
-- performs these operations; anonymous/authenticated PostgREST access is denied.
CREATE TABLE IF NOT EXISTS patient_protocol_snapshots (
  id UUID PRIMARY KEY,
  patient_id BIGINT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  protocol_data TEXT NOT NULL,
  clinician_id BIGINT NOT NULL,
  clinician_username TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_patient_protocol_snapshots_patient
  ON patient_protocol_snapshots(patient_id, created_at DESC);
ALTER TABLE patient_protocol_snapshots ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON patient_protocol_snapshots FROM anon, authenticated;
