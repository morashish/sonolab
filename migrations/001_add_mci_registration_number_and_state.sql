-- =============================================================================
-- Migration 001 — Add MCI Registration Number and State to registrations
-- Table: conference_registrations
--
-- Non-destructive and idempotent: only ADDs two nullable columns.
-- Existing rows are untouched (both columns will be NULL for them).
-- Safe to run more than once. Review before running in PgAdmin / psql.
-- =============================================================================

BEGIN;

ALTER TABLE conference_registrations
  ADD COLUMN IF NOT EXISTS mci_registration_number VARCHAR(100),
  ADD COLUMN IF NOT EXISTS state                   VARCHAR(100);

COMMIT;

-- Verify:
-- SELECT column_name, data_type, character_maximum_length, is_nullable
--   FROM information_schema.columns
--  WHERE table_name = 'conference_registrations'
--    AND column_name IN ('mci_registration_number', 'state');
