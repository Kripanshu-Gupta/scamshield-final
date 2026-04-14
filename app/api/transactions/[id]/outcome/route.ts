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

  let body: { outcome?: string };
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
    const result = await pool.query(
      `UPDATE transactions SET outcome = $1 WHERE id = $2 OR transaction_id = $2 RETURNING *`,
      [outcome, id]
    );
    if (result.rowCount === 0) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    return NextResponse.json({ data: result.rows[0] });
  } catch (err) {
    console.error('POST /api/transactions/[id]/outcome error:', err);
    return NextResponse.json({ error: 'Failed to update outcome' }, { status: 500 });
  }
}
