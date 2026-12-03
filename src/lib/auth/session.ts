// src/lib/auth/session.ts — Salted scrypt password hashing and HMAC-SHA256 signed session cookies
import crypto from 'crypto';

export const SESSION_COOKIE_NAME = 'dettore_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface SessionPayload {
  userId: string;
  email: string;
  iat: number;
  exp: number;
}

let ephemeralSessionSecret: string | null = null;

function getSessionSecret(): string {
  const envSecret = process.env.AUTH_SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }
  if (!ephemeralSessionSecret) {
    // Derive deterministic fallback from TOKEN_ENCRYPTION_KEY if set, otherwise ephemeral per-process random
    const encKey = process.env.TOKEN_ENCRYPTION_KEY?.trim();
    if (encKey) {
      ephemeralSessionSecret = crypto.createHash('sha256').update(`session:${encKey}`).digest('hex');
    } else {
      ephemeralSessionSecret = crypto.randomBytes(32).toString('hex');
      if (process.env.NODE_ENV === 'production') {
        console.warn('[Auth] AUTH_SESSION_SECRET not set; using ephemeral session signing key.');
      }
    }
  }
  return ephemeralSessionSecret;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;

  const expected = Buffer.from(keyHex, 'hex');
  const actual = crypto.scryptSync(password, salt, 64);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

export function signSessionToken(userId: string, email: string): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = {
    userId,
    email,
    iat: now,
    exp: now + SESSION_TTL_SECONDS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${sig}`;
}

export function verifySessionToken(token: string | undefined | null): SessionPayload | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payloadB64)
    .digest('base64url');

  const bufA = Buffer.from(sigB64, 'utf8');
  const bufB = Buffer.from(expectedSig, 'utf8');
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as SessionPayload;
    const now = Math.floor(Date.now() / 1000);
    if (!parsed.userId || !parsed.email || typeof parsed.exp !== 'number' || parsed.exp <= now) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function getCookieSecurityOptions(requestUrl?: string, forwardedProto?: string | null) {
  const isHttps =
    forwardedProto === 'https' ||
    (requestUrl ? requestUrl.startsWith('https://') : false);

  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: isHttps,
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  };
}
