-- =============================================================================
-- Migration v2: Store payment proof in PostgreSQL (no filesystem)
-- Run this in PgAdmin 4 Query Tool ONCE on your existing database
-- =============================================================================

ALTER TABLE conference_registrations
  ADD COLUMN IF NOT EXISTS payment_proof_data      BYTEA,
  ADD COLUMN IF NOT EXISTS payment_proof_mime_type VARCHAR(100);

-- =============================================================================
-- END OF MIGRATION
-- =============================================================================
