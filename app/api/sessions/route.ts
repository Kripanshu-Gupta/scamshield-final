import { NextRequest, NextResponse } from 'next/server';
import redis from '@/lib/redis';

export async function POST(request: NextRequest) {
  let body: { transactionId?: string; cardValue?: number; retailerName?: string; scamPattern?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const sessionId = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  const sessionData = {
    sessionId,
    transactionId: body.transactionId || '',
    cardValue: body.cardValue || 0,
    retailerName: body.retailerName || '',
    scamPattern: body.scamPattern || 'NORMAL',
    createdAt: new Date().toISOString(),
    cardActivated: false,
    balanceLoaded: false,
    numbersShared: false,
  };

  try {
    await redis.set(`session:${sessionId}`, JSON.stringify(sessionData), 'EX', 1800); // 30 min TTL
    return NextResponse.json({ sessionId, data: sessionData }, { status: 201 });
  } catch (err) {
    console.error('POST /api/sessions error:', err);
    // Return a graceful fallback if Redis is unavailable
    return NextResponse.json({ sessionId, data: sessionData }, { status: 201 });
  }
}
