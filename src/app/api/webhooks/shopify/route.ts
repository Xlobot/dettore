// src/app/api/webhooks/shopify/route.ts — Verified Shopify webhook receiver (orders, refunds, uninstall)
import { NextRequest, NextResponse } from 'next/server';
import { normalizeShopDomain, verifyShopifyWebhookHmac } from '@/lib/integrations/crypto';
import { appendWebhookTransaction, disconnectShopByDomain } from '@/lib/integrations/store';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const secret = process.env.SHOPIFY_API_SECRET || '';
  if (!secret) {
    return NextResponse.json(
      { error: 'SHOPIFY_API_SECRET is not configured.' },
      { status: 503 }
    );
  }

  const rawBody = await req.text();
  const hmacHeader = req.headers.get('x-shopify-hmac-sha256');
  if (!verifyShopifyWebhookHmac(rawBody, hmacHeader, secret)) {
    return NextResponse.json({ error: 'Invalid webhook HMAC signature.' }, { status: 401 });
  }

  const topic = req.headers.get('x-shopify-topic') || '';
  const shopDomain = normalizeShopDomain(req.headers.get('x-shopify-shop-domain') || '');

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  if (topic === 'app/uninstalled' && shopDomain) {
    disconnectShopByDomain(shopDomain);
    return NextResponse.json({ ok: true, topic });
  }

  if (topic === 'orders/create' || topic === 'orders/updated') {
    const id = String(payload.id || Date.now());
    const name = String(payload.name || `#${id}`);
    const total = Number(payload.total_price || 0);
    const createdAt = String(payload.created_at || new Date().toISOString()).slice(0, 10);
    const finStatus = String(payload.financial_status || 'pending');

    appendWebhookTransaction('shopify', {
      id: `shopify-${id}`,
      date: createdAt,
      description: `Shopify Order ${name}`,
      amount: total,
      category: 'revenue',
      source: 'Shopify',
      status: finStatus === 'paid' ? 'completed' : 'pending',
    });
  } else if (topic === 'refunds/create') {
    const id = String(payload.id || Date.now());
    const createdAt = String(payload.created_at || new Date().toISOString()).slice(0, 10);
    const transactions = Array.isArray(payload.transactions)
      ? (payload.transactions as Array<{ amount?: string | number }>)
      : [];
    const refundAmt = transactions.reduce((sum, t) => sum + Number(t.amount || 0), 0);

    appendWebhookTransaction('shopify', {
      id: `shopify-refund-${id}`,
      date: createdAt,
      description: `Shopify Refund #${id}`,
      amount: -Math.abs(refundAmt),
      category: 'refund',
      source: 'Shopify',
      status: 'completed',
    });
  }

  return NextResponse.json({ ok: true, topic });
}
