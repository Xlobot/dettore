// src/app/api/ledger/route.ts — Unified ledger snapshot for Dashboard & P&L
import { NextResponse } from 'next/server';
import { getLedgerSnapshot } from '@/lib/integrations/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const snapshot = getLedgerSnapshot();
  return NextResponse.json(snapshot, {
    status: 200,
    headers: { 'Cache-Control': 'no-store' },
  });
}
