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
