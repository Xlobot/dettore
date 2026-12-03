// src/lib/integrations/crypto.ts — Token encryption, shop validation, and Shopify HMAC verification
import crypto from 'crypto';

const SHOP_DOMAIN_REGEX = /^[a-zA-Z0-9][a-zA-Z0-9-]{0,99}\.myshopify\.com$/;

let ephemeralDevKey: Buffer | null = null;

function getEncryptionKey(): Buffer {
  const configured = process.env.TOKEN_ENCRYPTION_KEY?.trim();
  if (configured) {
    if (/^[0-9a-fA-F]{64}$/.test(configured)) {
      return Buffer.from(configured, 'hex');
    }
    return crypto.createHash('sha256').update(configured).digest();
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('TOKEN_ENCRYPTION_KEY is required in production to store integration tokens.');
  }

  if (!ephemeralDevKey) {
    ephemeralDevKey = crypto.randomBytes(32);
    console.warn('[Integrations] TOKEN_ENCRYPTION_KEY not set; using ephemeral dev key.');
  }
  return ephemeralDevKey;
}

export function encryptToken(plaintext: string): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString('base64')}.${authTag.toString('base64')}.${encrypted.toString('base64')}`;
}

export function decryptToken(ciphertext: string): string {
  const parts = ciphertext.split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed encrypted token payload.');
  }
  const [ivB64, tagB64, dataB64] = parts;
  const key = getEncryptionKey();
  const decipher = crypto.createDecipheriv(
    'aes-256-gcm',
    key,
    Buffer.from(ivB64, 'base64')
  );
  decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataB64, 'base64')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

/**
 * Normalizes and strictly validates a Shopify myshopify.com store domain to prevent SSRF/open redirects.
 */
export function normalizeShopDomain(rawInput: string): string | null {
  const cleaned = rawInput
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '');

  if (!cleaned || !SHOP_DOMAIN_REGEX.test(cleaned)) {
    return null;
  }
  return cleaned;
}

export function timingSafeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Verifies Shopify OAuth callback HMAC-SHA256 query signature.
 */
export function verifyShopifyOAuthHmac(searchParams: URLSearchParams, secret: string): boolean {
  const hmac = searchParams.get('hmac');
  if (!hmac || !secret) return false;

  const entries: string[] = [];
  searchParams.forEach((value, key) => {
    if (key !== 'hmac' && key !== 'signature') {
      entries.push(`${key}=${value}`);
    }
  });
  entries.sort();

  const digest = crypto
    .createHmac('sha256', secret)
    .update(entries.join('&'))
    .digest('hex');

  return timingSafeCompare(digest, hmac);
}

/**
 * Verifies Shopify webhook X-Shopify-Hmac-Sha256 signature against the raw request body.
 */
export function verifyShopifyWebhookHmac(
  rawBody: string,
  hmacHeader: string | null,
  secret: string
): boolean {
  if (!hmacHeader || !secret) return false;
  const digest = crypto
    .createHmac('sha256', secret)
    .update(rawBody, 'utf8')
    .digest('base64');
  return timingSafeCompare(digest, hmacHeader);
}
