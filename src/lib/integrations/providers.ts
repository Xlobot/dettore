// src/lib/integrations/providers.ts — OAuth 2.0 & API sync adapters for Shopify, Xero, and QuickBooks
import { type Transaction } from '@/lib/mockData';
import { normalizeShopDomain } from './crypto';
import {
  type ProviderId,
  getDecryptedTokens,
  getStoredConnection,
  saveConnection,
  saveSyncedTransactions,
} from './store';

export interface ProviderReadiness {
  id: ProviderId;
  name: string;
  configured: boolean;
  supportsCustomToken: boolean;
  missingEnvVars: string[];
  requiresShopDomain: boolean;
}

export function isValidProvider(value: string): value is ProviderId {
  return value === 'shopify' || value === 'xero' || value === 'quickbooks';
}

export function getAppBaseUrl(requestUrl?: string): string {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, '');
  }
  if (requestUrl) {
    return new URL(requestUrl).origin;
  }
  const port = process.env.PORT || '3000';
  return `http://localhost:${port}`;
}

export function getProviderReadiness(): Record<ProviderId, ProviderReadiness> {
  const shopifyMissing = [
    !process.env.SHOPIFY_API_KEY && 'SHOPIFY_API_KEY',
    !process.env.SHOPIFY_API_SECRET && 'SHOPIFY_API_SECRET',
  ].filter(Boolean) as string[];

  const hasShopifyCustomToken = Boolean(
    process.env.SHOPIFY_SHOP_DOMAIN && process.env.SHOPIFY_ADMIN_ACCESS_TOKEN
  );

  const xeroMissing = [
    !process.env.XERO_CLIENT_ID && 'XERO_CLIENT_ID',
    !process.env.XERO_CLIENT_SECRET && 'XERO_CLIENT_SECRET',
  ].filter(Boolean) as string[];

  const qbMissing = [
    !process.env.QUICKBOOKS_CLIENT_ID && 'QUICKBOOKS_CLIENT_ID',
    !process.env.QUICKBOOKS_CLIENT_SECRET && 'QUICKBOOKS_CLIENT_SECRET',
  ].filter(Boolean) as string[];

  return {
    shopify: {
      id: 'shopify',
      name: 'Shopify',
      configured: shopifyMissing.length === 0 || hasShopifyCustomToken,
      supportsCustomToken: hasShopifyCustomToken,
      missingEnvVars: hasShopifyCustomToken ? [] : shopifyMissing,
      requiresShopDomain: true,
    },
    xero: {
      id: 'xero',
      name: 'Xero',
      configured: xeroMissing.length === 0,
      supportsCustomToken: false,
      missingEnvVars: xeroMissing,
      requiresShopDomain: false,
    },
    quickbooks: {
      id: 'quickbooks',
      name: 'QuickBooks',
      configured: qbMissing.length === 0,
      supportsCustomToken: false,
      missingEnvVars: qbMissing,
      requiresShopDomain: false,
    },
  };
}

export function buildAuthorizeUrl(
  provider: ProviderId,
  state: string,
  baseUrl: string,
  shopParam?: string | null
): { url: string; shop?: string } {
  const redirectUri = `${baseUrl}/api/integrations/${provider}/callback`;

  if (provider === 'shopify') {
    const shop = normalizeShopDomain(shopParam || process.env.SHOPIFY_SHOP_DOMAIN || '');
    if (!shop) {
      throw new Error('A valid *.myshopify.com store domain is required.');
    }
    const clientId = process.env.SHOPIFY_API_KEY;
    if (!clientId) {
      throw new Error('SHOPIFY_API_KEY is not configured.');
    }
    const scopes = process.env.SHOPIFY_SCOPES || 'read_orders';
    const params = new URLSearchParams({
      client_id: clientId,
      scope: scopes,
      redirect_uri: redirectUri,
      state,
    });
    return {
      url: `https://${shop}/admin/oauth/authorize?${params.toString()}`,
      shop,
    };
  }

  if (provider === 'xero') {
    const clientId = process.env.XERO_CLIENT_ID;
    if (!clientId) {
      throw new Error('XERO_CLIENT_ID is not configured.');
    }
    const scopes =
      process.env.XERO_SCOPES ||
      'offline_access accounting.transactions.read accounting.reports.read';
    const params = new URLSearchParams({
      response_type: 'code',
      client_id: clientId,
      redirect_uri: redirectUri,
      scope: scopes,
      state,
    });
    return { url: `https://login.xero.com/identity/connect/authorize?${params.toString()}` };
  }

  // QuickBooks Online
  const clientId = process.env.QUICKBOOKS_CLIENT_ID;
  if (!clientId) {
    throw new Error('QUICKBOOKS_CLIENT_ID is not configured.');
  }
  const params = new URLSearchParams({
    client_id: clientId,
    scope: 'com.intuit.quickbooks.accounting',
    redirect_uri: redirectUri,
    response_type: 'code',
    state,
  });
  return { url: `https://appcenter.intuit.com/connect/oauth2?${params.toString()}` };
}

export async function exchangeOAuthCode(
  provider: ProviderId,
  searchParams: URLSearchParams,
  baseUrl: string
): Promise<void> {
  const code = searchParams.get('code');
  if (!code) {
    throw new Error('Missing authorization code from provider callback.');
  }
  const redirectUri = `${baseUrl}/api/integrations/${provider}/callback`;

  if (provider === 'shopify') {
    const shop = normalizeShopDomain(searchParams.get('shop') || '');
    if (!shop) throw new Error('Invalid shop parameter in Shopify callback.');

    const res = await fetch(`https://${shop}/admin/oauth/access_token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: process.env.SHOPIFY_API_KEY,
        client_secret: process.env.SHOPIFY_API_SECRET,
        code,
      }),
    });
    if (!res.ok) {
      throw new Error(`Shopify token exchange failed (${res.status}).`);
    }
    const data = (await res.json()) as { access_token: string; scope?: string };
    saveConnection('shopify', {
      status: 'connected',
      mode: 'oauth',
      accountLabel: shop,
      accessToken: data.access_token,
      scopes: data.scope ? data.scope.split(',') : [],
    });
    return;
  }

  if (provider === 'xero') {
    const basicAuth = Buffer.from(
      `${process.env.XERO_CLIENT_ID}:${process.env.XERO_CLIENT_SECRET}`
    ).toString('base64');
    const res = await fetch('https://identity.xero.com/connect/token', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basicAuth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
      }),
    });
    if (!res.ok) {
      throw new Error(`Xero token exchange failed (${res.status}).`);
    }
    const tokenData = (await res.json()) as {
      access_token: string;
      refresh_token?: string;
      expires_in?: number;
    };

    // Fetch first connected Xero organization tenant
    let tenantId: string | null = null;
    let tenantName = 'Xero Organization';
    const tenantsRes = await fetch('https://api.xero.com/connections', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    if (tenantsRes.ok) {
      const tenants = (await tenantsRes.json()) as Array<{ tenantId: string; tenantName?: string }>;
      if (tenants[0]) {
        tenantId = tenants[0].tenantId;
        tenantName = tenants[0].tenantName || tenantName;
      }
    }

    saveConnection('xero', {
      status: 'connected',
      mode: 'oauth',
      accountLabel: tenantName,
      tenantId,
      accessToken: tokenData.access_token,
      refreshToken: tokenData.refresh_token ?? null,
      expiresInSeconds: tokenData.expires_in ?? 1800,
    });
    return;
  }

  // QuickBooks
  const realmId = searchParams.get('realmId');
  const basicAuth = Buffer.from(
    `${process.env.QUICKBOOKS_CLIENT_ID}:${process.env.QUICKBOOKS_CLIENT_SECRET}`
  ).toString('base64');
  const res = await fetch('https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basicAuth}`,
      Accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri,
    }),
  });
  if (!res.ok) {
    throw new Error(`QuickBooks token exchange failed (${res.status}).`);
  }
  const tokenData = (await res.json()) as {
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
  };
  saveConnection('quickbooks', {
    status: 'connected',
    mode: 'oauth',
    accountLabel: realmId ? `Realm ${realmId}` : 'QuickBooks Company',
    tenantId: realmId,
    accessToken: tokenData.access_token,
    refreshToken: tokenData.refresh_token ?? null,
    expiresInSeconds: tokenData.expires_in ?? 3600,
  });
}

async function syncShopifyOrders(shop: string, accessToken: string): Promise<Transaction[]> {
  const query = `
    query RecentOrders {
      orders(first: 20, sortKey: CREATED_AT, reverse: true) {
        edges {
          node {
            id
            name
            createdAt
            displayFinancialStatus
            totalPriceSet { shopMoney { amount } }
            totalRefundedSet { shopMoney { amount } }
          }
        }
      }
    }
  `;

  const res = await fetch(`https://${shop}/admin/api/2025-01/graphql.json`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Access-Token': accessToken,
    },
    body: JSON.stringify({ query }),
  });

  if (!res.ok) {
    throw new Error(`Shopify GraphQL sync failed (${res.status}).`);
  }

  const json = (await res.json()) as {
    data?: {
      orders?: {
        edges: Array<{
          node: {
            id: string;
            name: string;
            createdAt: string;
            displayFinancialStatus: string;
            totalPriceSet: { shopMoney: { amount: string } };
            totalRefundedSet: { shopMoney: { amount: string } };
          };
        }>;
      };
    };
  };

  const edges = json.data?.orders?.edges ?? [];
  return edges.map(({ node }) => {
    const gross = Number(node.totalPriceSet?.shopMoney?.amount || 0);
    const refunded = Number(node.totalRefundedSet?.shopMoney?.amount || 0);
    const isRefund = refunded > 0 && refunded >= gross;
    return {
      id: `shopify-${node.id.split('/').pop() || node.name}`,
      date: node.createdAt.slice(0, 10),
      description: `Shopify Order ${node.name}`,
      amount: isRefund ? -refunded : gross - refunded,
      category: isRefund ? 'refund' : 'revenue',
      source: 'Shopify',
      status: node.displayFinancialStatus === 'PAID' ? 'completed' : 'pending',
    };
  });
}

async function syncXeroInvoices(tenantId: string, accessToken: string): Promise<Transaction[]> {
  const res = await fetch('https://api.xero.com/api.xro/2.0/Invoices?page=1', {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Xero-tenant-id': tenantId,
      Accept: 'application/json',
    },
  });
  if (!res.ok) {
    throw new Error(`Xero sync failed (${res.status}).`);
  }
  const data = (await res.json()) as {
    Invoices?: Array<{
      InvoiceID: string;
      InvoiceNumber?: string;
      Type?: string;
      DateString?: string;
      Total?: number;
      Status?: string;
      Contact?: { Name?: string };
    }>;
  };
  return (data.Invoices ?? []).slice(0, 20).map((inv) => {
    const isExpense = inv.Type === 'ACCPAY';
    const amt = Number(inv.Total || 0);
    return {
      id: `xero-${inv.InvoiceID}`,
      date: (inv.DateString || new Date().toISOString()).slice(0, 10),
      description: `${inv.Contact?.Name || 'Xero'} · ${inv.InvoiceNumber || 'Invoice'}`,
      amount: isExpense ? -Math.abs(amt) : Math.abs(amt),
      category: isExpense ? 'expense' : 'revenue',
      source: 'Xero',
      status: inv.Status === 'PAID' ? 'completed' : 'pending',
    };
  });
}

async function syncQuickBooksInvoices(realmId: string, accessToken: string): Promise<Transaction[]> {
  const baseUrl =
    process.env.QUICKBOOKS_ENVIRONMENT === 'production'
      ? 'https://quickbooks.api.intuit.com'
      : 'https://sandbox-quickbooks.api.intuit.com';

  const sql = encodeURIComponent('SELECT * FROM Invoice ORDERBY MetaData.CreateTime DESC MAXRESULTS 20');
  const res = await fetch(`${baseUrl}/v3/company/${realmId}/query?query=${sql}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json',
    },
  });
  if (!res.ok) {
    throw new Error(`QuickBooks sync failed (${res.status}).`);
  }
  const data = (await res.json()) as {
    QueryResponse?: {
      Invoice?: Array<{
        Id: string;
        DocNumber?: string;
        TxnDate?: string;
        TotalAmt?: number;
        Balance?: number;
        CustomerRef?: { name?: string };
      }>;
    };
  };
  return (data.QueryResponse?.Invoice ?? []).map((inv) => ({
    id: `qb-${inv.Id}`,
    date: inv.TxnDate || new Date().toISOString().slice(0, 10),
    description: `${inv.CustomerRef?.name || 'QuickBooks'} · Invoice #${inv.DocNumber || inv.Id}`,
    amount: Number(inv.TotalAmt || 0),
    category: 'revenue',
    source: 'QuickBooks',
    status: Number(inv.Balance || 0) === 0 ? 'completed' : 'pending',
  }));
}

export async function syncProviderData(provider: ProviderId): Promise<{
  mode: string;
  syncedCount: number;
}> {
  const conn = getStoredConnection(provider);
  if (conn.mode === 'demo') {
    saveSyncedTransactions(provider, []);
    return { mode: 'demo', syncedCount: 12 };
  }

  const { accessToken } = getDecryptedTokens(provider);
  if (!accessToken) {
    throw new Error(`Missing access token for ${provider}. Please reconnect.`);
  }

  let txns: Transaction[] = [];
  if (provider === 'shopify') {
    if (!conn.accountLabel) throw new Error('Missing Shopify store domain.');
    txns = await syncShopifyOrders(conn.accountLabel, accessToken);
  } else if (provider === 'xero') {
    if (!conn.tenantId) throw new Error('Missing Xero tenant ID.');
    txns = await syncXeroInvoices(conn.tenantId, accessToken);
  } else {
    if (!conn.tenantId) throw new Error('Missing QuickBooks realm ID.');
    txns = await syncQuickBooksInvoices(conn.tenantId, accessToken);
  }

  saveSyncedTransactions(provider, txns);
  return { mode: conn.mode, syncedCount: txns.length };
}
