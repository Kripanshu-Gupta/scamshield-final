require('dotenv').config({ path: '.env.local' });
const crypto = require('crypto');
const { faker } = require('@faker-js/faker');
const { Pool } = require('pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

function hashCard(number) {
  return crypto.createHash('sha256').update(number.replace(/\s+/g, '')).digest('hex');
}

// risk_score is 0–1000 (matching the RISK engine format in the example transactions)
const FRAUD_CARDS = [
  { card_number:'4111111111110001', cardholder_name:'Alice Johnson',     cardholder_email:'alice.j73@gmail.com',        card_expiry:'09/27', card_type:'Visa Gift Card',        card_value:500,  retailer_name:'CVS Pharmacy',   retailer_city:'Chicago, IL',       scam_pattern:'IRS_IMPERSONATION',      risk_level:'HIGH',   risk_score:931, delay_seconds:600, outcome:'ABANDONED', risk_factors:['high_amount_single_card','first_time_buyer_for_program','customer_on_phone_during_checkout'] },
  { card_number:'4111111111110002', cardholder_name:'Robert Chen',       cardholder_email:'r.chen@yahoo.com',           card_expiry:'11/26', card_type:'Visa Gift Card',        card_value:300,  retailer_name:'Walgreens',      retailer_city:'Houston, TX',       scam_pattern:'SSN_SCAM',               risk_level:'MEDIUM', risk_score:820, delay_seconds:420, outcome:'ABANDONED', risk_factors:['medium_amount','customer_on_phone_during_checkout'] },
  { card_number:'4111111111110003', cardholder_name:'Margaret Williams', cardholder_email:'m.williams63@aol.com',       card_expiry:'07/28', card_type:'Google Play Card',      card_value:250,  retailer_name:'Walmart',        retailer_city:'Phoenix, AZ',       scam_pattern:'GRANDPARENT_SCAM',       risk_level:'MEDIUM', risk_score:810, delay_seconds:420, outcome:'ABANDONED', risk_factors:['unusual_card_type_for_age','medium_amount'] },
  { card_number:'4111111111110004', cardholder_name:'David Kim',         cardholder_email:'dkim@hotmail.com',           card_expiry:'03/27', card_type:'Visa Gift Card',        card_value:400,  retailer_name:'Target',         retailer_city:'Philadelphia, PA',  scam_pattern:'UTILITY_THREAT',         risk_level:'HIGH',   risk_score:875, delay_seconds:600, outcome:'OVERRIDE',  risk_factors:['high_amount_single_card','customer_on_phone_during_checkout'] },
  { card_number:'4111111111110005', cardholder_name:'Jennifer Martinez', cardholder_email:'jenny.m@gmail.com',          card_expiry:'12/26', card_type:'Apple Gift Card',       card_value:300,  retailer_name:'Best Buy',       retailer_city:'San Antonio, TX',   scam_pattern:'TECH_SUPPORT_SCAM',      risk_level:'HIGH',   risk_score:912, delay_seconds:600, outcome:'ABANDONED', risk_factors:['high_amount_single_card','first_time_buyer_for_program','recent_multi_store_giftcard_inquiries'] },
  { card_number:'4111111111110006', cardholder_name:'Michael Brown',     cardholder_email:'m.brown@outlook.com',        card_expiry:'05/27', card_type:'Vanilla Visa',          card_value:200,  retailer_name:'Dollar General', retailer_city:'San Diego, CA',     scam_pattern:'CARD_DRAINING',          risk_level:'MEDIUM', risk_score:795, delay_seconds:420, outcome:'ABANDONED', risk_factors:['sequential_card_numbers','display_card_purchase'] },
  { card_number:'4111111111110007', cardholder_name:'Linda Thompson',    cardholder_email:'lthompson@gmail.com',        card_expiry:'08/27', card_type:'Amazon Gift Card',      card_value:600,  retailer_name:'Walmart',        retailer_city:'Dallas, TX',        scam_pattern:'LOTTERY_SCAM',           risk_level:'HIGH',   risk_score:944, delay_seconds:600, outcome:'ABANDONED', risk_factors:['high_amount_single_card','first_time_buyer_for_program','customer_on_phone_during_checkout'] },
  { card_number:'4111111111110008', cardholder_name:'Susan Davis',       cardholder_email:'susandavis85@yahoo.com',     card_expiry:'10/26', card_type:'Google Play Card',      card_value:350,  retailer_name:'CVS Pharmacy',   retailer_city:'Jacksonville, FL',  scam_pattern:'ROMANCE_SCAM',           risk_level:'HIGH',   risk_score:903, delay_seconds:600, outcome:'ESCALATED', risk_factors:['repeated_purchases_different_cards','customer_on_phone_during_checkout'] },
  { card_number:'4111111111110009', cardholder_name:'James Wilson',      cardholder_email:'jwilson@company.com',        card_expiry:'06/27', card_type:'Visa Gift Card',        card_value:800,  retailer_name:'Walgreens',      retailer_city:'Columbus, OH',      scam_pattern:'EMPLOYEE_IMPERSONATION', risk_level:'HIGH',   risk_score:958, delay_seconds:600, outcome:'ABANDONED', risk_factors:['high_amount_single_card','multiple_activations_same_session'] },
  { card_number:'4111111111110010', cardholder_name:'Patricia Moore',    cardholder_email:'pmoore@gmail.com',           card_expiry:'01/28', card_type:'Mastercard Gift Card',  card_value:450,  retailer_name:'Target',         retailer_city:'Austin, TX',        scam_pattern:'RESALE_FRAUD',           risk_level:'HIGH',   risk_score:887, delay_seconds:600, outcome:'OVERRIDE',  risk_factors:['high_amount_single_card','recent_multi_store_giftcard_inquiries'] },
  { card_number:'5500000000000001', cardholder_name:'Kevin Lee',         cardholder_email:'k.lee@gmail.com',            card_expiry:'04/27', card_type:'Amazon Gift Card',      card_value:350,  retailer_name:'Kroger',         retailer_city:'Memphis, TN',       scam_pattern:'PHISHING_REDEMPTION',    risk_level:'HIGH',   risk_score:928, delay_seconds:600, outcome:'ABANDONED', risk_factors:['online_redemption_attempt','card_number_exposed'] },
  { card_number:'5500000000000002', cardholder_name:'Nancy Garcia',      cardholder_email:'nancy.g@outlook.com',        card_expiry:'09/26', card_type:'Apple Gift Card',       card_value:200,  retailer_name:'Walmart',        retailer_city:'Louisville, KY',    scam_pattern:'ACCOUNT_TAKEOVER',       risk_level:'MEDIUM', risk_score:843, delay_seconds:420, outcome:'ABANDONED', risk_factors:['credential_mismatch','unusual_ip_location'] },
  { card_number:'5500000000000003', cardholder_name:'Charles Anderson',  cardholder_email:'c.anderson@gmail.com',       card_expiry:'02/28', card_type:'Visa Gift Card',        card_value:750,  retailer_name:'CVS Pharmacy',   retailer_city:'Portland, OR',      scam_pattern:'CARDING_ATTACK',         risk_level:'HIGH',   risk_score:971, delay_seconds:600, outcome:'ESCALATED', risk_factors:['bot_velocity_pattern','sequential_card_numbers','multiple_decline_attempts'] },
  { card_number:'5500000000000004', cardholder_name:'Barbara Jackson',   cardholder_email:'b.jackson@company.com',      card_expiry:'07/27', card_type:'Vanilla Visa',          card_value:1000, retailer_name:'Target',         retailer_city:'Oklahoma City, OK', scam_pattern:'BEC_FRAUD',              risk_level:'HIGH',   risk_score:966, delay_seconds:600, outcome:'ESCALATED', risk_factors:['high_amount_single_card','bulk_corporate_purchase_pattern'] },
  { card_number:'5500000000000005', cardholder_name:'Thomas Harris',     cardholder_email:'tharris@yahoo.com',          card_expiry:'11/27', card_type:'Google Play Card',      card_value:300,  retailer_name:'Dollar General', retailer_city:'Las Vegas, NV',     scam_pattern:'MARKETPLACE_SCAM',       risk_level:'MEDIUM', risk_score:832, delay_seconds:420, outcome:'ABANDONED', risk_factors:['medium_amount','customer_on_phone_during_checkout'] },
  { card_number:'5500000000000006', cardholder_name:'Dorothy White',     cardholder_email:'d.white@gmail.com',          card_expiry:'03/28', card_type:'Amazon Gift Card',      card_value:500,  retailer_name:'Walgreens',      retailer_city:'Albuquerque, NM',   scam_pattern:'INVESTMENT_SCAM',        risk_level:'HIGH',   risk_score:938, delay_seconds:600, outcome:'ABANDONED', risk_factors:['high_amount_single_card','first_time_buyer_for_program','customer_on_phone_during_checkout'] },
  { card_number:'5500000000000007', cardholder_name:'Christopher Lewis', cardholder_email:'chris.lewis@hotmail.com',    card_expiry:'08/26', card_type:'Visa Gift Card',        card_value:400,  retailer_name:'Kroger',         retailer_city:'Tucson, AZ',        scam_pattern:'GOVERNMENT_GRANT',       risk_level:'HIGH',   risk_score:897, delay_seconds:600, outcome:'OVERRIDE',  risk_factors:['high_amount_single_card','customer_on_phone_during_checkout'] },
  { card_number:'5500000000000008', cardholder_name:'Helen Robinson',    cardholder_email:'helen.r@gmail.com',          card_expiry:'05/28', card_type:'Mastercard Gift Card',  card_value:350,  retailer_name:'Walmart',        retailer_city:'Atlanta, GA',       scam_pattern:'FAKE_EMPLOYMENT',        risk_level:'MEDIUM', risk_score:851, delay_seconds:420, outcome:'ABANDONED', risk_factors:['medium_amount','recent_check_deposit_pattern'] },
  { card_number:'5500000000000009', cardholder_name:'Daniel Walker',     cardholder_email:'d.walker@yahoo.com',         card_expiry:'01/27', card_type:'Apple Gift Card',       card_value:299,  retailer_name:'Best Buy',       retailer_city:'Colorado Springs',  scam_pattern:'SUBSCRIPTION_RENEWAL',   risk_level:'MEDIUM', risk_score:818, delay_seconds:420, outcome:'ABANDONED', risk_factors:['medium_amount','customer_on_phone_during_checkout'] },
  { card_number:'5500000000000010', cardholder_name:'Ashley Hall',       cardholder_email:'ashley.h@gmail.com',         card_expiry:'06/28', card_type:'Google Play Card',      card_value:600,  retailer_name:'Target',         retailer_city:'Raleigh, NC',       scam_pattern:'API_SCRAPING',           risk_level:'HIGH',   risk_score:952, delay_seconds:600, outcome:'ABANDONED', risk_factors:['bot_velocity_pattern','high_amount_single_card','api_enumeration_detected'] },
];

// ── Normal card data helpers ───────────────────────────────────────────────────
const RETAILERS  = ['CVS Pharmacy','Walmart','Walgreens','Target','Kroger','Dollar General','Best Buy','7-Eleven'];
const CITIES     = ['New York, NY','Los Angeles, CA','Chicago, IL','Houston, TX','Phoenix, AZ','Philadelphia, PA','San Antonio, TX','San Diego, CA','Dallas, TX','San Jose, CA'];
const CARD_TYPES = ['Visa Gift Card','Mastercard Gift Card','Vanilla Visa','Amazon Gift Card','Google Play Card','Apple Gift Card'];

const NORMAL_RISK_FACTORS = [
  ['repeat_buyer_at_retailer','low_amount','no_recent_giftcard_inquiry_history'],
  ['low_amount','known_loyalty_id'],
  ['repeat_buyer_at_retailer','low_amount'],
  ['low_amount','daytime_purchase'],
  ['known_loyalty_id','low_amount','no_recent_giftcard_inquiry_history'],
];

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function randInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function padCard(n) {
  const s = String(n).padStart(4, '0');
  return `4000000000000${s}`.slice(-16);
}

async function seed() {
  const client = await pool.connect();
  try {
    // Recreate table with all columns
    await client.query(`
      DROP TABLE IF EXISTS transactions;
      CREATE TABLE transactions (
        id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        transaction_id       VARCHAR(50)  NOT NULL,
        created_at           TIMESTAMP    NOT NULL DEFAULT NOW(),
        card_number_hash     VARCHAR(64),
        cardholder_name      VARCHAR(100),
        cardholder_email     VARCHAR(255),
        card_expiry          VARCHAR(7),
        retailer_name        VARCHAR(100) NOT NULL,
        retailer_city        VARCHAR(100) NOT NULL,
        card_type            VARCHAR(50)  NOT NULL,
        card_value           INTEGER      NOT NULL,
        risk_score           INTEGER      NOT NULL,
        risk_level           VARCHAR(10)  NOT NULL,
        decision             VARCHAR(10)  NOT NULL DEFAULT 'ALLOW',
        risk_flagged         BOOLEAN      NOT NULL DEFAULT FALSE,
        is_fraud             BOOLEAN      NOT NULL DEFAULT FALSE,
        scam_pattern         VARCHAR(40)  NOT NULL DEFAULT 'NORMAL',
        risk_factors         TEXT[]       NOT NULL DEFAULT '{}',
        outcome              VARCHAR(20)  NOT NULL,
        delay_seconds        INTEGER      NOT NULL DEFAULT 0,
        displaced_within_24h BOOLEAN      NOT NULL DEFAULT FALSE,
        clerk_acknowledged   BOOLEAN      NOT NULL DEFAULT FALSE,
        qr_scanned           BOOLEAN      NOT NULL DEFAULT FALSE
      );
      CREATE INDEX idx_transactions_card_hash  ON transactions (card_number_hash);
      CREATE INDEX idx_transactions_is_fraud   ON transactions (is_fraud);
      CREATE INDEX idx_transactions_created_at ON transactions (created_at DESC);
    `);
    console.log('✓ Table recreated with card columns\n');

    // ── INSERT 20 FRAUD cards ─────────────────────────────────────────────────
    console.log('Inserting 20 FRAUD transactions…');
    for (const c of FRAUD_CARDS) {
      const txnId = 'TXN-2026-' + faker.string.numeric(5);
      await client.query(
        `INSERT INTO transactions
          (transaction_id, created_at, card_number_hash, cardholder_name, cardholder_email, card_expiry,
           retailer_name, retailer_city, card_type, card_value,
           risk_score, risk_level, decision, risk_flagged, is_fraud, scam_pattern, risk_factors,
           outcome, delay_seconds, displaced_within_24h, clerk_acknowledged, qr_scanned)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22)`,
        [
          txnId,
          faker.date.recent({ days: 30 }),
          hashCard(c.card_number),
          c.cardholder_name,
          c.cardholder_email,
          c.card_expiry,
          c.retailer_name,
          c.retailer_city,
          c.card_type,
          c.card_value,
          c.risk_score,
          c.risk_level,
          'FLAG',  // decision
          true,    // risk_flagged — RISK team has flagged this card
          true,    // is_fraud
          c.scam_pattern,
          c.risk_factors,
          c.outcome,
          c.delay_seconds,
          c.outcome === 'ESCALATED',
          c.outcome !== 'ABANDONED',
          c.outcome === 'ESCALATED',
        ]
      );
      console.log(`  ⚠ FRAUD  [${c.risk_level.padEnd(6)}] ${txnId} — ${c.scam_pattern}`);
    }

    // ── INSERT 80 NORMAL cards ────────────────────────────────────────────────
    console.log('\nInserting 80 NORMAL transactions…');
    for (let i = 1; i <= 80; i++) {
      const cn = padCard(i);
      const txnId = 'TXN-2026-' + faker.string.numeric(5);
      await client.query(
        `INSERT INTO transactions
          (transaction_id, created_at, card_number_hash, cardholder_name, cardholder_email, card_expiry,
           retailer_name, retailer_city, card_type, card_value,
           risk_score, risk_level, decision, risk_flagged, is_fraud, scam_pattern, risk_factors,
           outcome, delay_seconds, displaced_within_24h, clerk_acknowledged, qr_scanned)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22)`,
        [
          txnId,
          faker.date.recent({ days: 30 }),
          hashCard(cn),
          faker.person.fullName(),
          faker.internet.email(),
          `${String(randInt(1,12)).padStart(2,'0')}/${randInt(26,29)}`,
          pick(RETAILERS),
          pick(CITIES),
          pick(CARD_TYPES),
          randInt(25, 195),
          randInt(50, 299),  // 0–1000 risk score; normal cards stay low
          'LOW',
          'ALLOW',           // decision
          false,             // risk_flagged
          false,             // is_fraud
          'NORMAL',
          pick(NORMAL_RISK_FACTORS),
          'ALLOWED',
          0,
          false, false, false,
        ]
      );
      if (i % 20 === 0) console.log(`  ✓ Normal: ${i}/80 inserted`);
    }

    console.log('\n✓ Seed complete — 100 transactions (20 fraud · 80 normal)');
    console.log('\n━━ FRAUD TEST CARDS ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    FRAUD_CARDS.forEach((c, i) => {
      const fmt = c.card_number.replace(/(.{4})/g,'$1 ').trim();
      console.log(`  ${String(i+1).padStart(2)}. ${fmt}  →  ${c.scam_pattern}`);
    });
    console.log('\n━━ SAMPLE NORMAL CARDS (any 4000-0000-0000-0001 to 0080) ━━━━━━━━');
    for (let i = 1; i <= 5; i++) {
      const cn = padCard(i);
      console.log(`      ${cn.replace(/(.{4})/g,'$1 ').trim()}`);
    }

  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const RETAILERS = ['CVS Pharmacy', 'Walmart', 'Walgreens', 'Target', 'Kroger'];
const CITIES = ['Mumbai', 'Delhi', 'Bengaluru', 'Chennai', 'Hyderabad', 'Pune'];
const CARD_TYPES = ['Visa Gift Card', 'Mastercard Gift Card', 'Vanilla Visa', 'Amazon Gift Card', 'Google Play Card'];
const SCAM_PATTERNS = ['IRS_IMPERSONATION', 'TECH_SUPPORT', 'ROMANCE_SCAM', 'LOTTERY_SCAM'];

function rand(min, max) {
  return Math.random() * (max - min) + min;
}
function randInt(min, max) {
  return Math.floor(rand(min, max + 1));
}
function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

async function seed() {
  const client = await pool.connect();
  try {
    // Drop and recreate table
    await client.query(`
      DROP TABLE IF EXISTS transactions;
      CREATE TABLE transactions (
        id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        transaction_id       VARCHAR(50) NOT NULL,
        created_at           TIMESTAMP NOT NULL DEFAULT NOW(),
        retailer_name        VARCHAR(100) NOT NULL,
        retailer_city        VARCHAR(100) NOT NULL,
        card_type            VARCHAR(50) NOT NULL,
        card_value           INTEGER NOT NULL,
        risk_score           DECIMAL(4,2) NOT NULL,
        risk_level           VARCHAR(10) NOT NULL,
        is_fraud             BOOLEAN NOT NULL DEFAULT FALSE,
        scam_pattern         VARCHAR(30) NOT NULL,
        outcome              VARCHAR(20) NOT NULL,
        delay_seconds        INTEGER NOT NULL DEFAULT 0,
        displaced_within_24h BOOLEAN NOT NULL DEFAULT FALSE,
        clerk_acknowledged   BOOLEAN NOT NULL DEFAULT FALSE,
        qr_scanned           BOOLEAN NOT NULL DEFAULT FALSE
      );
    `);
    console.log('✓ Table recreated');

    // ---------- 80 NORMAL transactions ----------
    for (let i = 0; i < 80; i++) {
      const txn = {
        transaction_id: 'TXN-2026-' + faker.string.numeric(5),
        created_at: faker.date.recent({ days: 30 }),
        retailer_name: pick(RETAILERS),
        retailer_city: pick(CITIES),
        card_type: pick(CARD_TYPES),
        card_value: randInt(25, 200),
        risk_score: parseFloat(rand(0.05, 0.35).toFixed(2)),
        risk_level: 'LOW',
        is_fraud: false,
        scam_pattern: 'NORMAL',
        outcome: 'ALLOWED',
        delay_seconds: 0,
        displaced_within_24h: false,
        clerk_acknowledged: false,
        qr_scanned: false,
      };
      await client.query(
        `INSERT INTO transactions
          (transaction_id, created_at, retailer_name, retailer_city, card_type, card_value,
           risk_score, risk_level, is_fraud, scam_pattern, outcome,
           delay_seconds, displaced_within_24h, clerk_acknowledged, qr_scanned)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
        [
          txn.transaction_id, txn.created_at, txn.retailer_name, txn.retailer_city,
          txn.card_type, txn.card_value, txn.risk_score, txn.risk_level,
          txn.is_fraud, txn.scam_pattern, txn.outcome, txn.delay_seconds,
          txn.displaced_within_24h, txn.clerk_acknowledged, txn.qr_scanned,
        ]
      );
      console.log(`  + Normal: ${txn.transaction_id}`);
    }

    // ---------- 20 FRAUD transactions ----------
    // risk_level: 14 HIGH, 6 MEDIUM
    // outcome: 12 ABANDONED, 5 OVERRIDE, 3 ESCALATED
    // displaced_within_24h: 3 true
    // qr_scanned: 8 true
    // clerk_acknowledged: 14 true

    const riskLevels    = [...Array(14).fill('HIGH'), ...Array(6).fill('MEDIUM')];
    const outcomes      = [...Array(12).fill('ABANDONED'), ...Array(5).fill('OVERRIDE'), ...Array(3).fill('ESCALATED')];
    const displaced     = [...Array(3).fill(true),  ...Array(17).fill(false)];
    const qrScanned     = [...Array(8).fill(true),  ...Array(12).fill(false)];
    const clerkAck      = [...Array(14).fill(true), ...Array(6).fill(false)];

    // shuffle helper
    function shuffle(arr) {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    }
    shuffle(riskLevels); shuffle(outcomes); shuffle(displaced);
    shuffle(qrScanned); shuffle(clerkAck);

    for (let i = 0; i < 20; i++) {
      const rl = riskLevels[i];
      const txn = {
        transaction_id: 'TXN-2026-' + faker.string.numeric(5),
        created_at: faker.date.recent({ days: 30 }),
        retailer_name: pick(RETAILERS),
        retailer_city: pick(CITIES),
        card_type: pick(CARD_TYPES),
        card_value: randInt(200, 1000),
        risk_score: parseFloat(rand(0.75, 0.98).toFixed(2)),
        risk_level: rl,
        is_fraud: true,
        scam_pattern: pick(SCAM_PATTERNS),
        outcome: outcomes[i],
        delay_seconds: rl === 'HIGH' ? 600 : 420,
        displaced_within_24h: displaced[i],
        clerk_acknowledged: clerkAck[i],
        qr_scanned: qrScanned[i],
      };
      await client.query(
        `INSERT INTO transactions
          (transaction_id, created_at, retailer_name, retailer_city, card_type, card_value,
           risk_score, risk_level, is_fraud, scam_pattern, outcome,
           delay_seconds, displaced_within_24h, clerk_acknowledged, qr_scanned)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
        [
          txn.transaction_id, txn.created_at, txn.retailer_name, txn.retailer_city,
          txn.card_type, txn.card_value, txn.risk_score, txn.risk_level,
          txn.is_fraud, txn.scam_pattern, txn.outcome, txn.delay_seconds,
          txn.displaced_within_24h, txn.clerk_acknowledged, txn.qr_scanned,
        ]
      );
      console.log(`  + Fraud [${rl}]: ${txn.transaction_id} — ${txn.scam_pattern} → ${txn.outcome}`);
    }

    console.log('\n✓ Seed complete — 100 transactions inserted (80 normal · 20 fraud)');
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
