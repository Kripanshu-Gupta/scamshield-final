-- ScamShield 2.0 Database Schema — v2
-- Run this before seeding

DROP TABLE IF EXISTS transactions;

CREATE TABLE transactions (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id       VARCHAR(50)  NOT NULL,
  created_at           TIMESTAMP    NOT NULL DEFAULT NOW(),

  -- Card identity (card number stored as SHA-256 hash only — never plaintext)
  card_number_hash     VARCHAR(64),
  cardholder_name      VARCHAR(100),
  cardholder_email     VARCHAR(255),
  mobile_number        VARCHAR(20),  -- used for displacement detection (same user retry)
  card_expiry          VARCHAR(7),  -- MM/YY

  -- Transaction details
  retailer_name        VARCHAR(100) NOT NULL,
  retailer_city        VARCHAR(100) NOT NULL,
  card_type            VARCHAR(50)  NOT NULL,
  card_value           INTEGER      NOT NULL,

  -- Risk assessment (risk_flagged = flagged by RISK team for intervention)
  risk_score           INTEGER      NOT NULL,  -- 0–1000 (matches RISK engine format)
  risk_level           VARCHAR(10)  NOT NULL CHECK (risk_level IN ('HIGH','MEDIUM','LOW')),
  risk_band            VARCHAR(10)  GENERATED ALWAYS AS (risk_level) STORED,
  decision             VARCHAR(10)  NOT NULL CHECK (decision IN ('ALLOW','FLAG')),
  risk_flagged         BOOLEAN      NOT NULL DEFAULT FALSE,
  is_fraud             BOOLEAN      NOT NULL DEFAULT FALSE,
  scam_pattern         VARCHAR(40)  NOT NULL DEFAULT 'NORMAL',
  risk_factors         TEXT[]       NOT NULL DEFAULT '{}',

  -- Outcome tracking
  outcome              VARCHAR(20)  NOT NULL CHECK (outcome IN ('ALLOWED','ABANDONED','OVERRIDE','ESCALATED')),
  delay_seconds        INTEGER      NOT NULL DEFAULT 0,
  displaced_within_24h BOOLEAN      NOT NULL DEFAULT FALSE,
  clerk_acknowledged   BOOLEAN      NOT NULL DEFAULT FALSE,
  qr_scanned           BOOLEAN      NOT NULL DEFAULT FALSE
);

CREATE INDEX idx_transactions_is_fraud   ON transactions (is_fraud);
CREATE INDEX idx_transactions_created_at ON transactions (created_at DESC);
CREATE INDEX idx_transactions_outcome    ON transactions (outcome);
CREATE INDEX idx_transactions_card_hash  ON transactions (card_number_hash);
