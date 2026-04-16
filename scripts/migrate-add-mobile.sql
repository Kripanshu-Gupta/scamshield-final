-- Migration: add mobile_number column for displacement detection
-- Run once on existing databases:
--   psql $DATABASE_URL -f scripts/migrate-add-mobile.sql

ALTER TABLE transactions
  ADD COLUMN IF NOT EXISTS mobile_number VARCHAR(20);
