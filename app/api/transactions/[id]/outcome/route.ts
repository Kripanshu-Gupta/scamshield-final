import { NextRequest, NextResponse } from 'next/server';
import pool from '@/lib/db';

const VALID_OUTCOMES = ['ALLOWED', 'ABANDONED', 'OVERRIDE', 'ESCALATED'] as const;

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!id || !/^[a-zA-Z0-9_-]+$/.test(id)) {
    return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
  }

  let body: { outcome?: string; card_value?: number; card_type?: string; risk_level?: string; scam_pattern?: string; retailer_name?: string; retailer_city?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const outcome = body?.outcome;
  if (!outcome || !VALID_OUTCOMES.includes(outcome as typeof VALID_OUTCOMES[number])) {
    return NextResponse.json({ error: 'Invalid outcome value' }, { status: 400 });
  }

  try {
    // Try to update existing row first
    const result = await pool.query(
      `UPDATE transactions SET outcome = $1 WHERE id::text = $2 OR transaction_id = $2 RETURNING *`,
      [outcome, id]
    );

    if (result.rowCount === 0) {
      // No existing row — insert a new completed transaction record so it shows in dashboard
      const isFraud  = outcome !== 'ALLOWED';
      const riskLevel = (body.risk_level ?? 'HIGH').toUpperCase();
      const riskScore = riskLevel === 'HIGH' ? 850 : riskLevel === 'MEDIUM' ? 550 : 250;
      const insert = await pool.query(
        `INSERT INTO transactions (
          transaction_id, card_type, card_value, retailer_name, retailer_city,
          risk_score, risk_level, decision, risk_flagged, is_fraud, scam_pattern,
          outcome, delay_seconds, displaced_within_24h, risk_factors
        ) VALUES (
          $1, $2, $3, $4, $5,
          $6, $7, $8, $9, $10, $11,
          $12, 0, false, '{}'
        ) RETURNING *`,
        [
          id,
          body.card_type    ?? 'Gift Card',
          body.card_value   ?? 0,
          body.retailer_name ?? 'Store',
          body.retailer_city ?? 'Unknown',
          riskScore,
          riskLevel,
          isFraud ? 'FLAG' : 'ALLOW',
          isFraud,
          isFraud,
          body.scam_pattern ?? 'NORMAL',
          outcome,
        ]
      );
      return NextResponse.json({ data: insert.rows[0] });
    }

    return NextResponse.json({ data: result.rows[0] });
  } catch (err) {
    console.error('POST /api/transactions/[id]/outcome error:', err);
    return NextResponse.json({ error: 'Failed to update outcome' }, { status: 500 });
  }
}
