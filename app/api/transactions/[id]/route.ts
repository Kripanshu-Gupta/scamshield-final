import { NextRequest, NextResponse } from 'next/server';
import pool from '@/lib/db';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!id || !/^[a-zA-Z0-9_-]+$/.test(id)) {
    return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
  }
  try {
    const result = await pool.query(
      'SELECT * FROM transactions WHERE id = $1 OR transaction_id = $1 LIMIT 1',
      [id]
    );
    if (result.rows.length === 0) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    return NextResponse.json({ data: result.rows[0] });
  } catch (err) {
    console.error('GET /api/transactions/[id] error:', err);
    return NextResponse.json({ error: 'Failed to fetch transaction' }, { status: 500 });
  }
}
