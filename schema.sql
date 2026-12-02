-- =============================================================================
-- Sono Cath Lab Workshop — Conference Registration Schema
-- Compatible with PostgreSQL 13+ | Run directly in PgAdmin 4 Query Tool
-- =============================================================================

-- ─── Enum Types ───────────────────────────────────────────────────────────────

-- Drop & recreate enums safely (guards idempotent re-runs)
DO $$ BEGIN
  CREATE TYPE sex_type AS ENUM ('male', 'female', 'other');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE registration_status AS ENUM (
    'pending_payment',
    'pending_verification',
    'confirmed',
    'rejected'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ─── Main Table ───────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS conference_registrations (

  -- Primary key (surrogate; registration_id is the business key)
  id                    BIGSERIAL           PRIMARY KEY,

  -- Unique human-readable registration identifier
  registration_id       VARCHAR(60)         NOT NULL UNIQUE,

  -- ── Personal Information ────────────────────────────────────────────────
  full_name             VARCHAR(255)        NOT NULL,
  email                 VARCHAR(255)        NOT NULL,
  mobile                VARCHAR(15)         NOT NULL,
  age                   SMALLINT            NOT NULL,
  sex                   sex_type            NOT NULL,
  address               TEXT                NOT NULL,
  organisation          VARCHAR(255)        NOT NULL,
  designation           VARCHAR(255)        NOT NULL,
  mci_registration_number VARCHAR(100),
  state                 VARCHAR(100),
  hotel_stay           BOOLEAN             NOT NULL DEFAULT FALSE,

  -- ── Payment Information (file stored as BYTEA — no filesystem dependency) ─
  transaction_id          VARCHAR(255),
  payment_proof_path      VARCHAR(500),       -- original filename, display only
  payment_proof_data      BYTEA,              -- binary file contents
  payment_proof_mime_type VARCHAR(100),       -- e.g. image/jpeg
  payment_submitted_at    TIMESTAMPTZ,

  -- ── Admin / Moderation ──────────────────────────────────────────────────
  admin_notes           TEXT,
  reviewed_by           VARCHAR(255),
  reviewed_at           TIMESTAMPTZ,

  -- ── Status ──────────────────────────────────────────────────────────────
  status                registration_status NOT NULL DEFAULT 'pending_payment',

  -- ── Audit Timestamps ────────────────────────────────────────────────────
  created_at            TIMESTAMPTZ         NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ         NOT NULL DEFAULT NOW(),

  -- ── Column-level Constraints ────────────────────────────────────────────
  CONSTRAINT age_range        CHECK (age >= 18 AND age <= 100),
  CONSTRAINT mobile_digits    CHECK (mobile ~ '^[0-9]{10}$'),
  CONSTRAINT email_format     CHECK (
    email ~* '^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$'
  )
);

-- Migration for databases created before these columns existed
ALTER TABLE conference_registrations
  ADD COLUMN IF NOT EXISTS mci_registration_number VARCHAR(100),
  ADD COLUMN IF NOT EXISTS state                   VARCHAR(100);

-- ─── Indexes ──────────────────────────────────────────────────────────────────

-- Lookups by email (registration duplicate check)
CREATE INDEX IF NOT EXISTS idx_reg_email
  ON conference_registrations (email);

-- Lookups by mobile
CREATE INDEX IF NOT EXISTS idx_reg_mobile
  ON conference_registrations (mobile);

-- Admin dashboard filtering by status
CREATE INDEX IF NOT EXISTS idx_reg_status
  ON conference_registrations (status);

-- Chronological ordering for admin list
CREATE INDEX IF NOT EXISTS idx_reg_created_at
  ON conference_registrations (created_at DESC);

-- Full-text search across name / email / organisation (useful for admin search)
CREATE INDEX IF NOT EXISTS idx_reg_fulltext
  ON conference_registrations
  USING GIN (
    to_tsvector('english',
      COALESCE(full_name, '') || ' ' ||
      COALESCE(email,     '') || ' ' ||
      COALESCE(mobile,    '') || ' ' ||
      COALESCE(organisation, '')
    )
  );

-- ─── Auto-update updated_at Trigger ──────────────────────────────────────────

CREATE OR REPLACE FUNCTION fn_set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Drop trigger first so the script is idempotent
DROP TRIGGER IF EXISTS trg_registrations_updated_at
  ON conference_registrations;

CREATE TRIGGER trg_registrations_updated_at
  BEFORE UPDATE ON conference_registrations
  FOR EACH ROW
  EXECUTE FUNCTION fn_set_updated_at();

-- ─── Helpful View for Admin Dashboard ────────────────────────────────────────

CREATE OR REPLACE VIEW v_registration_summary AS
SELECT
  registration_id,
  full_name,
  email,
  mobile,
  age,
  sex::TEXT,
  organisation,
  designation,
  hotel_stay,
  status::TEXT,
  transaction_id,
  payment_proof_path,
  payment_submitted_at,
  admin_notes,
  created_at,
  updated_at,
  mci_registration_number,
  state
FROM conference_registrations
ORDER BY created_at DESC;

-- ─── Statistics View ──────────────────────────────────────────────────────────

CREATE OR REPLACE VIEW v_registration_stats AS
SELECT
  COUNT(*)                                                    AS total,
  COUNT(*) FILTER (WHERE status = 'pending_payment')          AS pending_payment,
  COUNT(*) FILTER (WHERE status = 'pending_verification')     AS pending_verification,
  COUNT(*) FILTER (WHERE status = 'confirmed')                AS confirmed,
  COUNT(*) FILTER (WHERE status = 'rejected')                 AS rejected,
  COUNT(*) FILTER (WHERE hotel_stay = TRUE)                   AS hotel_stay_requested
FROM conference_registrations;

-- =============================================================================
-- END OF SCHEMA — Execute this entire script in PgAdmin 4 Query Tool
-- =============================================================================
