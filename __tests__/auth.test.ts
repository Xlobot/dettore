// __tests__/auth.test.ts — Unit tests for Omkar profile store, scrypt hashing, and HMAC session tokens
import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import {
  hashPassword,
  verifyPassword,
  signSessionToken,
  verifySessionToken,
} from '../src/lib/auth/session';
import {
  findUserByEmail,
  authenticateUser,
  createUser,
  updateUserProfile,
  toPublicUser,
} from '../src/lib/auth/store';

describe('auth session & profile store', () => {
  const originalEnv = { ...process.env };
  let tempDir = '';

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dettore-auth-'));
    process.env.AUTH_STORE_PATH = path.join(tempDir, 'users.json');
    process.env.AUTH_SESSION_SECRET = 'test-session-secret-0123456789abcdef';
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('seeds the Omkar profile and authenticates with salted scrypt password', () => {
    const omkar = findUserByEmail('omkar@dettore.ai');
    expect(omkar).not.toBeNull();
    expect(omkar!.id).toBe('usr_omkar');
    expect(omkar!.name).toBe('Omkar');
    expect(toPublicUser(omkar!).initials).toBe('OM');

    const rawFile = fs.readFileSync(process.env.AUTH_STORE_PATH!, 'utf8');
    expect(rawFile).not.toContain('Omkar@2026');

    expect(authenticateUser('omkar@dettore.ai', 'Omkar@2026')?.id).toBe('usr_omkar');
    expect(authenticateUser('omkar@dettore.ai', 'wrong-password')).toBeNull();
  });

  it('hashes and verifies passwords and rejects tampered session tokens', () => {
    const hashed = hashPassword('StrongPass#2026');
    expect(verifyPassword('StrongPass#2026', hashed)).toBe(true);
    expect(verifyPassword('WrongPass#2026', hashed)).toBe(false);

    const token = signSessionToken('usr_omkar', 'omkar@dettore.ai');
    const verified = verifySessionToken(token);
    expect(verified?.userId).toBe('usr_omkar');
    expect(verified?.email).toBe('omkar@dettore.ai');

    const [payload, sig] = token.split('.');
    const tampered = `${payload}.${sig.slice(0, -2)}AA`;
    expect(verifySessionToken(tampered)).toBeNull();
  });

  it('creates new profiles, updates profile fields, and enforces validation', () => {
    const created = createUser({
      name: 'Riya Patel',
      email: 'riya@dettore.ai',
      password: 'Password#123',
      role: 'Controller',
    });

    expect(created.initials).toBe('RP');
    expect(() =>
      createUser({ name: 'Dup', email: 'riya@dettore.ai', password: 'Password#123' })
    ).toThrow(/already exists/i);

    const updated = updateUserProfile('usr_omkar', { role: 'Managing Partner' });
    expect(updated.role).toBe('Managing Partner');
    expect(updated.name).toBe('Omkar');
  });
});
