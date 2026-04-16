import { NextResponse } from 'next/server';
import pool from '@/lib/db';

export async function GET() {
  try {
    const [total, displaced, byPattern] = await Promise.all([
      pool.query(`SELECT COUNT(*) AS count FROM transactions WHERE is_fraud = true`),
      pool.query(
        `SELECT COUNT(*) AS count FROM transactions WHERE is_fraud = true AND displaced_within_24h = true`
      ),
      pool.query(`
        SELECT
          scam_pattern,
          COUNT(*) AS total,
          SUM(CASE WHEN displaced_within_24h = true THEN 1 ELSE 0 END) AS displaced
        FROM transactions
        WHERE is_fraud = true AND scam_pattern != 'NORMAL'
        GROUP BY scam_pattern
      `),
    ]);

    const totalFraud = Number.parseInt(total.rows[0].count, 10);
    const displacedCount = Number.parseInt(displaced.rows[0].count, 10);
    const currentRate =
      totalFraud > 0 ? Number.parseFloat(((displacedCount / totalFraud) * 100).toFixed(1)) : 0;

    const byPatternFormatted = byPattern.rows.map((r) => ({
      pattern: r.scam_pattern,
      total: Number.parseInt(r.total, 10),
      displaced: Number.parseInt(r.displaced, 10),
      rate:
        Number.parseInt(r.total, 10) > 0
          ? Number.parseFloat(((Number.parseInt(r.displaced, 10) / Number.parseInt(r.total, 10)) * 100).toFixed(1))
          : 0,
    }));

    return NextResponse.json({
      baselineRate: 67,
      currentRate,
      totalFlagged: totalFraud,
      displaced: displacedCount,
      trend: [
        { label: 'Week 1', value: 65 },
        { label: 'Week 2', value: 68 },
        { label: 'Week 3 (live)', value: 42 },
        { label: 'Week 3+', value: 18 },
        { label: 'Week 4 (now)', value: currentRate },
      ],
      byPattern: byPatternFormatted,
    });
  } catch (err) {
    console.error('GET /api/analytics/displacement error:', err);
    return NextResponse.json({ error: 'Failed to fetch displacement analytics' }, { status: 500 });
  }
}
