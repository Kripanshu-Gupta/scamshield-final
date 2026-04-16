import { NextResponse } from 'next/server';
import pool from '@/lib/db';

export async function GET() {
  try {
    const [interventions, overrides, displaced, avgDelay, daily, patterns, outcomes, abandonedValue] =
      await Promise.all([
        pool.query(`SELECT COUNT(*) AS count FROM transactions WHERE is_fraud = true`),
        pool.query(
          `SELECT COUNT(*) AS count FROM transactions WHERE is_fraud = true AND outcome = 'OVERRIDE'`
        ),
        pool.query(
          `SELECT COUNT(*) AS count FROM transactions WHERE is_fraud = true AND displaced_within_24h = true`
        ),
        pool.query(
          `SELECT AVG(delay_seconds)::numeric(10,1) AS avg FROM transactions WHERE is_fraud = true`
        ),
        pool.query(`
          SELECT
            DATE(created_at) AS day,
            COUNT(*) AS count
          FROM transactions
          WHERE is_fraud = true
            AND created_at >= NOW() - INTERVAL '14 days'
          GROUP BY day
          ORDER BY day ASC
        `),
        pool.query(`
          SELECT scam_pattern, COUNT(*) AS count
          FROM transactions
          WHERE is_fraud = true AND scam_pattern != 'NORMAL'
          GROUP BY scam_pattern
          ORDER BY count DESC
        `),
        pool.query(`
          SELECT outcome, COUNT(*) AS count
          FROM transactions
          WHERE is_fraud = true
          GROUP BY outcome
        `),
        // Sum of card_value for transactions where outcome is exactly 'ABANDONED'
        pool.query(`SELECT COALESCE(SUM(card_value),0) AS total_prevented FROM transactions WHERE outcome = 'ABANDONED'`),
      ]);

    const totalFraud = Number.parseInt(interventions.rows[0].count, 10);
    const overrideCount = Number.parseInt(overrides.rows[0].count, 10);
    const displacedCount = Number.parseInt(displaced.rows[0].count, 10);
    const avgSecs = Number.parseFloat(avgDelay.rows[0].avg || '0');
    const totalPreventedValue = Number.parseFloat(abandonedValue.rows[0].total_prevented || '0');

    return NextResponse.json({
      totalInterventions: totalFraud,
      totalFraudPreventedValue: totalPreventedValue,
      overrideRate: totalFraud > 0 ? Number.parseFloat(((overrideCount / totalFraud) * 100).toFixed(1)) : 0,
      displacementRate: totalFraud > 0 ? Number.parseFloat(((displacedCount / totalFraud) * 100).toFixed(1)) : 0,
      avgDelaySeconds: avgSecs,
      dailyInterventions: daily.rows,
      patternBreakdown: patterns.rows,
      outcomeSplit: outcomes.rows,
    });
  } catch (err) {
    console.error('GET /api/analytics/overview error:', err);
    return NextResponse.json({ error: 'Failed to fetch overview analytics' }, { status: 500 });
  }
}
