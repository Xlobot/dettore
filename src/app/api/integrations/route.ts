// src/app/api/integrations/route.ts — Integration status, readiness, and synced feed endpoint
import { NextResponse } from 'next/server';
import { getProviderReadiness } from '@/lib/integrations/providers';
import { getLedgerSnapshot } from '@/lib/integrations/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const snapshot = getLedgerSnapshot();
  const readiness = getProviderReadiness();

  return NextResponse.json(
    {
      connections: snapshot.connections,
      readiness,
      transactions: snapshot.transactions,
      hasLiveData: snapshot.hasLiveData,
    },
    {
      status: 200,
      headers: { 'Cache-Control': 'no-store' },
    }
  );
}
