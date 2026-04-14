import { NextRequest, NextResponse } from 'next/server';
import pool from '@/lib/db';

const ALLOWED_CARD_TYPES = [
  'Visa Gift Card',
  'Mastercard Gift Card',
  'Vanilla Visa',
  'Amazon Gift Card',
  'Google Play Card',
  'Apple Gift Card',
  'Gift Card',
];

interface MockTxn {
  id: string;
  transaction_id: string;
  created_at: string;
  retailer_name: string;
  retailer_city: string;
  card_type: string;
  card_value: number;
  risk_score: number;
  risk_level: string;
  is_fraud: boolean;
  scam_pattern: string;
  outcome: string;
  delay_seconds: number;
  displaced_within_24h: boolean;
  clerk_acknowledged: boolean;
  qr_scanned: boolean;
}

function buildMock(
  isFraud: boolean,
  card_value: number,
  card_type: string,
  retailer_name: string,
  retailer_city: string,
): MockTxn {
  const riskLevel = isFraud
    ? card_value >= 500 ? 'HIGH' : 'MEDIUM'
    : 'LOW';

  return {
    id: isFraud ? 'mock-fraud-001' : 'mock-normal-001',
    transaction_id: `TXN-2026-${String(Math.floor(Math.random() * 99999)).padStart(5, '0')}`,
    created_at: new Date().toISOString(),
    retailer_name,
    retailer_city,
    card_type,
    card_value,
    risk_score: isFraud ? 0.92 : 0.12,
    risk_level: riskLevel,
    is_fraud: isFraud,
    scam_pattern: isFraud ? 'IRS_IMPERSONATION' : 'NORMAL',
    outcome: isFraud ? 'ABANDONED' : 'ALLOWED',
    delay_seconds: riskLevel === 'HIGH' ? 600 : riskLevel === 'MEDIUM' ? 420 : 0,
    displaced_within_24h: false,
    clerk_acknowledged: false,
    qr_scanned: false,
  };
}

export async function POST(request: NextRequest) {
  let body: {
    card_type?: string;
    card_value?: number;
    retailer_name?: string;
    retailer_city?: string;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const card_value = Number(body.card_value);
  if (!card_value || card_value <= 0 || card_value > 10_000) {
    return NextResponse.json({ error: 'card_value must be between 1 and 10000' }, { status: 400 });
  }

  const rawType = String(body.card_type ?? '').trim().slice(0, 100);
  const card_type = ALLOWED_CARD_TYPES.includes(rawType) ? rawType : 'Gift Card';
  const retailer_name = String(body.retailer_name ?? 'Store').replace(/[<>"]/g, '').slice(0, 100);
  const retailer_city = String(body.retailer_city ?? 'City').replace(/[<>"]/g, '').slice(0, 100);

  // $200+ maps to a fraud transaction; under $200 maps to a normal transaction
  const isFraud = card_value >= 200;

  try {
    const result = await pool.query(
      'SELECT * FROM transactions WHERE is_fraud = $1 ORDER BY RANDOM() LIMIT 1',
      [isFraud],
    );

    if (result.rows.length === 0) {
      return NextResponse.json({
        is_fraud: isFraud,
        transaction: buildMock(isFraud, card_value, card_type, retailer_name, retailer_city),
      });
    }

    const row = result.rows[0];
    return NextResponse.json({
      is_fraud: isFraud,
      transaction: {
        ...row,
        card_value,
        card_type,
        retailer_name,
        retailer_city,
      },
    });
  } catch {
    // DB unavailable — use mock fallback so demo still works
    return NextResponse.json({
      is_fraud: isFraud,
      transaction: buildMock(isFraud, card_value, card_type, retailer_name, retailer_city),
    });
  }
}
