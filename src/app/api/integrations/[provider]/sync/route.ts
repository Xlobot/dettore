// src/app/api/integrations/[provider]/sync/route.ts — Triggers live API or demo sync for a connected provider
import { NextRequest, NextResponse } from 'next/server';
import { isValidProvider, syncProviderData } from '@/lib/integrations/providers';
import { getLedgerSnapshot, getStoredConnection } from '@/lib/integrations/store';

export const dynamic = 'force-dynamic';

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  if (!isValidProvider(provider)) {
    return NextResponse.json({ error: 'Unsupported integration provider.' }, { status: 404 });
  }

  const conn = getStoredConnection(provider);
  if (conn.status === 'disconnected') {
    return NextResponse.json(
      { error: `${conn.name} is disconnected. Connect it before syncing.` },
      { status: 400 }
    );
  }

  try {
    const result = await syncProviderData(provider);
    const snapshot = getLedgerSnapshot();
    return NextResponse.json({
      ok: true,
      ...result,
      connections: snapshot.connections,
      transactions: snapshot.transactions,
    });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 502 });
  }
}
