// src/app/api/integrations/[provider]/disconnect/route.ts — Revokes stored tokens and disconnects provider
import { NextRequest, NextResponse } from 'next/server';
import { isValidProvider } from '@/lib/integrations/providers';
import { disconnectProvider, getLedgerSnapshot } from '@/lib/integrations/store';

export const dynamic = 'force-dynamic';

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  if (!isValidProvider(provider)) {
    return NextResponse.json({ error: 'Unsupported integration provider.' }, { status: 404 });
  }

  disconnectProvider(provider);
  const snapshot = getLedgerSnapshot();
  return NextResponse.json({
    ok: true,
    connections: snapshot.connections,
    transactions: snapshot.transactions,
  });
}
