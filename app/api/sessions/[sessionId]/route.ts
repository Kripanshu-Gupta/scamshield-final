import { NextRequest, NextResponse } from 'next/server';
import redis from '@/lib/redis';

const MOCK_SESSION = {
  sessionId: 'demo-session',
  transactionId: 'TXN-2026-00482',
  cardValue: 500,
  retailerName: 'CVS Pharmacy',
  scamPattern: 'IRS_IMPERSONATION',
  createdAt: new Date().toISOString(),
  cardActivated: false,
  balanceLoaded: false,
  numbersShared: false,
};

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  const { sessionId } = await params;
  if (!sessionId || !/^[a-zA-Z0-9_-]+$/.test(sessionId)) {
    return NextResponse.json({ error: 'Invalid session ID' }, { status: 400 });
  }

  // Use mock for demo
  if (sessionId === 'demo-session') {
    return NextResponse.json({ data: MOCK_SESSION });
  }

  try {
    const raw = await redis.get(`session:${sessionId}`);
    if (!raw) {
      return NextResponse.json({ data: MOCK_SESSION }); // graceful fallback
    }
    const data = JSON.parse(raw);
    return NextResponse.json({ data });
  } catch (err) {
    console.error('GET /api/sessions/[sessionId] error:', err);
    return NextResponse.json({ data: MOCK_SESSION }); // graceful fallback
  }
}
