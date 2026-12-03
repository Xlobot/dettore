// __tests__/integrations.test.ts — Security, crypto, OAuth URL, and store tests for Shopify, Xero, and QuickBooks
import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import {
  encryptToken,
  decryptToken,
  normalizeShopDomain,
  verifyShopifyOAuthHmac,
  verifyShopifyWebhookHmac,
} from '../src/lib/integrations/crypto';
import {
  saveConnection,
  getDecryptedTokens,
  disconnectProvider,
  saveSyncedTransactions,
  appendWebhookTransaction,
  getLedgerSnapshot,
} from '../src/lib/integrations/store';
import { buildAuthorizeUrl, getProviderReadiness } from '../src/lib/integrations/providers';

describe('integrations crypto & validation', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env.TOKEN_ENCRYPTION_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('encrypts and decrypts tokens with AES-256-GCM and rejects tampered ciphertexts', () => {
    const encrypted = encryptToken('shpat_live_secret_token_123');
    expect(encrypted).not.toContain('shpat_live_secret_token_123');
    expect(decryptToken(encrypted)).toBe('shpat_live_secret_token_123');

    const parts = encrypted.split('.');
    const tampered = `${parts[0]}.${parts[1]}.AAAA`;
    expect(() => decryptToken(tampered)).toThrow();
  });

  it('normalizes valid myshopify.com domains and rejects SSRF / non-Shopify hosts', () => {
    expect(normalizeShopDomain('https://My-Store.myshopify.com/admin')).toBe('my-store.myshopify.com');
    expect(normalizeShopDomain('demo-shop.myshopify.com')).toBe('demo-shop.myshopify.com');
    expect(normalizeShopDomain('evil.com')).toBeNull();
    expect(normalizeShopDomain('my-store.myshopify.com.evil.com')).toBeNull();
    expect(normalizeShopDomain('127.0.0.1')).toBeNull();
  });

  it('verifies Shopify OAuth query HMACs and rejects tampered params', () => {
    const secret = 'shpss_test_secret';
    const params = new URLSearchParams({
      code: 'auth_code_123',
      shop: 'demo-store.myshopify.com',
      state: 'nonce_abc',
      timestamp: '1700000000',
    });

    const sorted = ['code=auth_code_123', 'shop=demo-store.myshopify.com', 'state=nonce_abc', 'timestamp=1700000000'].join('&');
    const hmac = crypto.createHmac('sha256', secret).update(sorted).digest('hex');
    params.set('hmac', hmac);

    expect(verifyShopifyOAuthHmac(params, secret)).toBe(true);

    params.set('shop', 'attacker.myshopify.com');
    expect(verifyShopifyOAuthHmac(params, secret)).toBe(false);
  });

  it('verifies Shopify webhook HMAC-SHA256 signatures against raw body', () => {
    const secret = 'shpss_webhook_secret';
    const body = JSON.stringify({ id: 99, total_price: '120.00' });
    const sig = crypto.createHmac('sha256', secret).update(body, 'utf8').digest('base64');

    expect(verifyShopifyWebhookHmac(body, sig, secret)).toBe(true);
    expect(verifyShopifyWebhookHmac(`${body} `, sig, secret)).toBe(false);
  });
});

describe('integrations providers & store', () => {
  const originalEnv = { ...process.env };
  let tempDir = '';

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dettore-int-'));
    process.env.INTEGRATIONS_STORE_PATH = path.join(tempDir, 'integrations.json');
    process.env.TOKEN_ENCRYPTION_KEY = 'abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789';
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('stores encrypted tokens and removes them on disconnect', () => {
    saveConnection('shopify', {
      status: 'connected',
      mode: 'oauth',
      accountLabel: 'acme.myshopify.com',
      accessToken: 'shpat_secret_123',
    });

    const rawFile = fs.readFileSync(process.env.INTEGRATIONS_STORE_PATH!, 'utf8');
    expect(rawFile).not.toContain('shpat_secret_123');
    expect(getDecryptedTokens('shopify').accessToken).toBe('shpat_secret_123');

    saveSyncedTransactions('shopify', [
      {
        id: 'shopify-1',
        date: '2026-12-01',
        description: 'Shopify Order #1001',
        amount: 450,
        category: 'revenue',
        source: 'Shopify',
        status: 'completed',
      },
    ]);

    appendWebhookTransaction('shopify', {
      id: 'shopify-2',
      date: '2026-12-02',
      description: 'Shopify Order #1002',
      amount: 900,
      category: 'revenue',
      source: 'Shopify',
      status: 'completed',
    });

    const snap = getLedgerSnapshot();
    expect(snap.hasLiveData).toBe(true);
    expect(snap.transactions.some((t) => t.id === 'shopify-2')).toBe(true);

    disconnectProvider('shopify');
    expect(getDecryptedTokens('shopify').accessToken).toBeNull();
    expect(getLedgerSnapshot().hasLiveData).toBe(false);
  });

  it('builds OAuth authorize URLs and reports readiness for all three providers', () => {
    process.env.SHOPIFY_API_KEY = 'key_shop';
    process.env.SHOPIFY_API_SECRET = 'sec_shop';
    process.env.XERO_CLIENT_ID = 'key_xero';
    process.env.XERO_CLIENT_SECRET = 'sec_xero';
    process.env.QUICKBOOKS_CLIENT_ID = 'key_qb';
    process.env.QUICKBOOKS_CLIENT_SECRET = 'sec_qb';

    const readiness = getProviderReadiness();
    expect(readiness.shopify.configured).toBe(true);
    expect(readiness.xero.configured).toBe(true);
    expect(readiness.quickbooks.configured).toBe(true);

    expect(
      buildAuthorizeUrl('shopify', 'st1', 'https://app.dettore.test', 'store-1.myshopify.com').url
    ).toContain('https://store-1.myshopify.com/admin/oauth/authorize');
    expect(buildAuthorizeUrl('xero', 'st2', 'https://app.dettore.test').url).toContain(
      'https://login.xero.com/identity/connect/authorize'
    );
    expect(buildAuthorizeUrl('quickbooks', 'st3', 'https://app.dettore.test').url).toContain(
      'https://appcenter.intuit.com/connect/oauth2'
    );
  });
});
