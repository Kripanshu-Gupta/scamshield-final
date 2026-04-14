import { NextResponse } from 'next/server';
import pool from '@/lib/db';

export async function GET() {
  try {
    const [cities, retailers] = await Promise.all([
      pool.query(`
        SELECT retailer_city AS city, COUNT(*) AS count
        FROM transactions
        WHERE is_fraud = true
        GROUP BY retailer_city
        ORDER BY count DESC
      `),
      pool.query(`
        SELECT retailer_name AS retailer, COUNT(*) AS count
        FROM transactions
        WHERE is_fraud = true
        GROUP BY retailer_name
        ORDER BY count DESC
      `),
    ]);

    return NextResponse.json({
      cities: cities.rows.map((r) => ({ city: r.city, count: Number.parseInt(r.count, 10) })),
      retailers: retailers.rows.map((r) => ({
        retailer: r.retailer,
        count: Number.parseInt(r.count, 10),
      })),
    });
  } catch (err) {
    console.error('GET /api/analytics/geo error:', err);
    return NextResponse.json({ error: 'Failed to fetch geo analytics' }, { status: 500 });
  }
}
