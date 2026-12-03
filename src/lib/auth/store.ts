// src/lib/auth/store.ts — Persistent user profile store with seeded Omkar profile
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { hashPassword, verifyPassword } from './session';

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  role: string;
  passwordHash: string;
  createdAt: string;
  updatedAt: string;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: string;
  initials: string;
  createdAt: string;
}

interface AuthStoreData {
  users: StoredUser[];
}

const DEFAULT_AUTH_PATH = path.join(process.cwd(), '.data', 'users.json');

function getAuthStorePath(): string {
  return process.env.AUTH_STORE_PATH || DEFAULT_AUTH_PATH;
}

export function computeInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'U';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

export function toPublicUser(user: StoredUser): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    initials: computeInitials(user.name),
    createdAt: user.createdAt,
  };
}

function buildSeedState(): AuthStoreData {
  const now = new Date().toISOString();
  const seedPassword = process.env.SEED_USER_PASSWORD || 'Omkar@2026';
  return {
    users: [
      {
        id: 'usr_omkar',
        name: 'Omkar',
        email: 'omkar@dettore.ai',
        role: 'Founder & CFO',
        passwordHash: hashPassword(seedPassword),
        createdAt: now,
        updatedAt: now,
      },
    ],
  };
}

function readAuthStore(): AuthStoreData {
  const storePath = getAuthStorePath();
  try {
    if (fs.existsSync(storePath)) {
      const parsed = JSON.parse(fs.readFileSync(storePath, 'utf8')) as AuthStoreData;
      if (Array.isArray(parsed?.users) && parsed.users.length > 0) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('[Auth Store] Failed to read users store, seeding defaults:', (err as Error).message);
  }

  const seeded = buildSeedState();
  writeAuthStore(seeded);
  return seeded;
}

function writeAuthStore(data: AuthStoreData): void {
  const storePath = getAuthStorePath();
  const dir = path.dirname(storePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(storePath, JSON.stringify(data, null, 2), 'utf8');
}

export function findUserByEmail(email: string): StoredUser | null {
  const normalized = email.trim().toLowerCase();
  const data = readAuthStore();
  return data.users.find((u) => u.email.toLowerCase() === normalized) ?? null;
}

export function findUserById(id: string): StoredUser | null {
  const data = readAuthStore();
  return data.users.find((u) => u.id === id) ?? null;
}

export function authenticateUser(email: string, password: string): PublicUser | null {
  const user = findUserByEmail(email);
  if (!user) return null;
  if (!verifyPassword(password, user.passwordHash)) return null;
  return toPublicUser(user);
}

export function createUser(input: {
  name: string;
  email: string;
  password: string;
  role?: string;
}): PublicUser {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const role = (input.role || 'Finance Member').trim();

  if (name.length < 2 || name.length > 80) {
    throw new Error('Name must be between 2 and 80 characters.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Enter a valid email address.');
  }
  if (input.password.length < 8) {
    throw new Error('Password must be at least 8 characters.');
  }

  const data = readAuthStore();
  if (data.users.some((u) => u.email.toLowerCase() === email)) {
    throw new Error('An account with this email already exists.');
  }

  const now = new Date().toISOString();
  const created: StoredUser = {
    id: `usr_${crypto.randomBytes(6).toString('hex')}`,
    name,
    email,
    role,
    passwordHash: hashPassword(input.password),
    createdAt: now,
    updatedAt: now,
  };

  data.users.push(created);
  writeAuthStore(data);
  return toPublicUser(created);
}

export function updateUserProfile(
  userId: string,
  updates: { name?: string; email?: string; role?: string }
): PublicUser {
  const data = readAuthStore();
  const idx = data.users.findIndex((u) => u.id === userId);
  if (idx === -1) {
    throw new Error('User profile not found.');
  }

  const current = data.users[idx];
  const nextName = updates.name !== undefined ? updates.name.trim() : current.name;
  const nextEmail = updates.email !== undefined ? updates.email.trim().toLowerCase() : current.email;
  const nextRole = updates.role !== undefined ? updates.role.trim() : current.role;

  if (nextName.length < 2 || nextName.length > 80) {
    throw new Error('Name must be between 2 and 80 characters.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) {
    throw new Error('Enter a valid email address.');
  }
  if (data.users.some((u) => u.id !== userId && u.email.toLowerCase() === nextEmail)) {
    throw new Error('Another profile already uses that email address.');
  }

  const updated: StoredUser = {
    ...current,
    name: nextName,
    email: nextEmail,
    role: nextRole || current.role,
    updatedAt: new Date().toISOString(),
  };

  data.users[idx] = updated;
  writeAuthStore(data);
  return toPublicUser(updated);
}
