// src/app/api/integrations/[provider]/callback/route.ts — Verifies state & HMAC, exchanges OAuth code, syncs ledger
import { NextRequest, NextResponse } from 'next/server';
import { timingSafeCompare, verifyShopifyOAuthHmac } from '@/lib/integrations/crypto';
import {
  exchangeOAuthCode,
  getAppBaseUrl,
  isValidProvider,
  syncProviderData,
} from '@/lib/integrations/providers';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  const baseUrl = getAppBaseUrl(req.url);

  if (!isValidProvider(provider)) {
    return NextResponse.redirect(`${baseUrl}/integrations?error=Unsupported+provider`);
  }

  const url = new URL(req.url);
  const state = url.searchParams.get('state') || '';
  const cookieState = req.cookies.get(`oauth_state_${provider}`)?.value || '';

  if (!state || !cookieState || !timingSafeCompare(state, cookieState)) {
    return NextResponse.redirect(`${baseUrl}/integrations?error=Invalid+OAuth+state`);
  }

  if (provider === 'shopify') {
    const secret = process.env.SHOPIFY_API_SECRET || '';
    if (!verifyShopifyOAuthHmac(url.searchParams, secret)) {
      return NextResponse.redirect(`${baseUrl}/integrations?error=Invalid+Shopify+HMAC+signature`);
    }
  }

  try {
    await exchangeOAuthCode(provider, url.searchParams, baseUrl);
    await syncProviderData(provider);

    const response = NextResponse.redirect(`${baseUrl}/integrations?connected=${provider}`);
    response.cookies.delete(`oauth_state_${provider}`);
    return response;
  } catch (err) {
    const message = encodeURIComponent((err as Error).message || 'OAuth callback failed');
    const response = NextResponse.redirect(`${baseUrl}/integrations?error=${message}`);
    response.cookies.delete(`oauth_state_${provider}`);
    return response;
  }
}
