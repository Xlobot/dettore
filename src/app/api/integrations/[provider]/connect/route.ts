// src/app/api/integrations/[provider]/connect/route.ts — Starts OAuth 2.0, Custom App token, or Demo connection
import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { normalizeShopDomain } from '@/lib/integrations/crypto';
import {
  buildAuthorizeUrl,
  getAppBaseUrl,
  getProviderReadiness,
  isValidProvider,
  syncProviderData,
} from '@/lib/integrations/providers';
import { saveConnection } from '@/lib/integrations/store';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  if (!isValidProvider(provider)) {
    return NextResponse.json({ error: 'Unsupported integration provider.' }, { status: 404 });
  }

  const url = new URL(req.url);
  const demoRequested = url.searchParams.get('demo') === '1';
  const shopParam = url.searchParams.get('shop');
  const readiness = getProviderReadiness()[provider];
  const baseUrl = getAppBaseUrl(req.url);

  // Explicit demo connection when OAuth keys are not configured yet
  if (demoRequested && !readiness.configured) {
    const label =
      provider === 'shopify'
        ? normalizeShopDomain(shopParam || '') || 'demo-store.myshopify.com'
        : `${readiness.name} Demo Workspace`;
    saveConnection(provider, {
      status: 'connected',
      mode: 'demo',
      accountLabel: label,
    });
    return NextResponse.redirect(`${baseUrl}/integrations?connected=${provider}&mode=demo`);
  }

  // Single-store Shopify Custom App shortcut (Admin API token in env)
  if (
    provider === 'shopify' &&
    process.env.SHOPIFY_ADMIN_ACCESS_TOKEN &&
    (shopParam || process.env.SHOPIFY_SHOP_DOMAIN)
  ) {
    const shop = normalizeShopDomain(shopParam || process.env.SHOPIFY_SHOP_DOMAIN || '');
    if (!shop) {
      return NextResponse.json(
        { error: 'Enter a valid *.myshopify.com store domain.' },
        { status: 400 }
      );
    }
    saveConnection('shopify', {
      status: 'connected',
      mode: 'custom_token',
      accountLabel: shop,
      accessToken: process.env.SHOPIFY_ADMIN_ACCESS_TOKEN,
      scopes: (process.env.SHOPIFY_SCOPES || 'read_orders').split(','),
    });
    try {
      await syncProviderData('shopify');
    } catch (err) {
      const msg = encodeURIComponent((err as Error).message);
      return NextResponse.redirect(`${baseUrl}/integrations?error=${msg}`);
    }
    return NextResponse.redirect(`${baseUrl}/integrations?connected=shopify&mode=custom_token`);
  }

  if (!readiness.configured) {
    return NextResponse.json(
      {
        error: `${readiness.name} OAuth credentials are not configured.`,
        missingEnvVars: readiness.missingEnvVars,
        hint: 'Add credentials to .env.local or pass ?demo=1 to test in demo mode.',
      },
      { status: 400 }
    );
  }

  try {
    const state = crypto.randomBytes(16).toString('hex');
    const { url: authUrl } = buildAuthorizeUrl(provider, state, baseUrl, shopParam);
    const response = NextResponse.redirect(authUrl);
    response.cookies.set(`oauth_state_${provider}`, state, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 600,
    });
    return response;
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
}
