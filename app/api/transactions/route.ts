import { NextRequest, NextResponse } from 'next/server';
import pool from '@/lib/db';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const fraud = searchParams.get('fraud');
  const limit = Number.parseInt(searchParams.get('limit') || '100', 10);
  const safeLimit = Math.min(Math.max(limit, 1), 500);

  try {
    let query = 'SELECT * FROM transactions';
    const params: (boolean | number)[] = [];

    if (fraud === 'true') {
      query += ' WHERE is_fraud = $1';
      params.push(true);
    } else if (fraud === 'false') {
      query += ' WHERE is_fraud = $1';
      params.push(false);
    }

    query += ' ORDER BY created_at DESC LIMIT $' + (params.length + 1);
    params.push(safeLimit);

    const result = await pool.query(query, params);
    return NextResponse.json({ data: result.rows });
  } catch (err) {
    console.error('GET /api/transactions error:', err);
    return NextResponse.json({ error: 'Failed to fetch transactions' }, { status: 500 });
  }
}

// Allowed values for whitelist validation
const ALLOWED_RISK_LEVELS = new Set(['HIGH', 'MEDIUM', 'LOW']);
const ALLOWED_OUTCOMES    = new Set(['ABANDONED', 'OVERRIDE', 'ESCALATED', 'ALLOWED']);
const ALLOWED_PATTERNS    = new Set([
  'NORMAL','IRS_IMPERSONATION','SSN_SCAM','GRANDPARENT_SCAM','UTILITY_THREAT',
  'TECH_SUPPORT_SCAM','CARD_DRAINING','LOTTERY_SCAM','ROMANCE_SCAM',
  'EMPLOYEE_IMPERSONATION','RESALE_FRAUD','PHISHING_REDEMPTION','ACCOUNT_TAKEOVER',
  'CARDING_ATTACK','BEC_FRAUD','MARKETPLACE_SCAM','INVESTMENT_SCAM',
  'GOVERNMENT_GRANT','FAKE_EMPLOYMENT','SUBSCRIPTION_RENEWAL','API_SCRAPING',
]);

function sanitizeStr(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  // Strip characters outside printable ASCII range to prevent injection
  return val.replace(/[^\x20-\x7E]/g, '').trim().slice(0, maxLen);
}

/**
 * POST /api/transactions
 * Simulate a flagged transaction and detect displacement.
 * Displacement = same mobile_number was flagged within the last 24 hours.
 */
export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const cardholderName = sanitizeStr(body.cardholder_name, 100);
  const mobileNumber   = sanitizeStr(body.mobile_number, 20); // optional — used for displacement detection
  const cardType       = sanitizeStr(body.card_type, 50);
  const retailerName   = sanitizeStr(body.retailer_name, 100);
  const retailerCity   = sanitizeStr(body.retailer_city, 100);
  const scamPattern    = sanitizeStr(body.scam_pattern, 40);
  const riskLevel      = sanitizeStr(body.risk_level, 10).toUpperCase() || 'LOW';
  const cardValue      = Number(body.card_value);

  // is_fraud defaults to true if not explicitly passed as false
  const isFraud  = body.is_fraud !== false;
  const decision = isFraud ? 'FLAG' : 'ALLOW';

  // Validate
  if (!ALLOWED_RISK_LEVELS.has(riskLevel)) {
    return NextResponse.json({ error: 'Invalid risk_level' }, { status: 400 });
  }
  if (scamPattern && !ALLOWED_PATTERNS.has(scamPattern)) {
    return NextResponse.json({ error: 'Invalid scam_pattern' }, { status: 400 });
  }
  if (!Number.isFinite(cardValue) || cardValue <= 0 || cardValue > 10000) {
    return NextResponse.json({ error: 'card_value must be a positive number up to 10000' }, { status: 400 });
  }

  // Derive risk score — caller can supply exact value, fall back to level-based default
  const extScore     = typeof body.risk_score === 'number' ? Math.min(1000, Math.max(0, Math.round(body.risk_score))) : null;
  const riskScore    = extScore ?? (riskLevel === 'HIGH' ? 850 : riskLevel === 'MEDIUM' ? 550 : 250);

  // Derive delay — caller can supply, fall back to defaults
  const extDelay     = typeof body.delay_seconds === 'number' ? Math.max(0, Math.round(body.delay_seconds)) : null;
  const finalDelay   = extDelay ?? (riskLevel === 'HIGH' ? 360 : riskLevel === 'MEDIUM' ? 300 : 0);

  // Outcome — caller can supply (e.g. 'ALLOWED' for normal txns), default based on fraud flag
  const rawOutcome   = sanitizeStr(body.outcome, 20).toUpperCase();
  const finalOutcome = ALLOWED_OUTCOMES.has(rawOutcome) ? rawOutcome : (isFraud ? 'ABANDONED' : 'ALLOWED');

  const finalPattern = ALLOWED_PATTERNS.has(scamPattern) ? scamPattern : 'NORMAL';
  const txnId        = `TXN-${Date.now()}`;

  try {
    // Displacement check: only run when this is a fraud txn and a mobile number was supplied
    let isDisplaced = false;
    if (isFraud && mobileNumber) {
      const prevCheck = await pool.query(
        `SELECT COUNT(*) AS count
         FROM transactions
         WHERE mobile_number = $1
           AND is_fraud = true
           AND created_at >= NOW() - INTERVAL '24 hours'`,
        [mobileNumber]
      );
      isDisplaced = Number.parseInt(prevCheck.rows[0].count, 10) > 0;
    }

    // Insert the transaction
    const insert = await pool.query(
      `INSERT INTO transactions (
        transaction_id, cardholder_name, mobile_number,
        card_type, card_value, retailer_name, retailer_city,
        risk_score, risk_level, decision,
        risk_flagged, is_fraud, scam_pattern,
        outcome, delay_seconds, displaced_within_24h, risk_factors
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7,
        $8, $9, $10,
        $11, $12, $13,
        $14, $15, $16, '{}'
      ) RETURNING *`,
      [
        txnId,
        cardholderName || 'Unknown',
        mobileNumber || null,
        cardType || 'Gift Card',
        cardValue,
        retailerName || 'Unknown',
        retailerCity || 'Unknown',
        riskScore,
        riskLevel,
        decision,
        isFraud, // risk_flagged
        isFraud, // is_fraud
        finalPattern,
        finalOutcome,
        finalDelay,
        isDisplaced,
      ]
    );

    return NextResponse.json({
      data: insert.rows[0],
      isDisplaced,
      message: isDisplaced
        ? 'DISPLACEMENT DETECTED — Same user retried within 24 hours'
        : isFraud ? 'Transaction flagged and recorded' : 'Transaction recorded',
    }, { status: 201 });
  } catch (err) {
    console.error('POST /api/transactions error:', err);
    return NextResponse.json({ error: 'Failed to save transaction' }, { status: 500 });
  }
}
