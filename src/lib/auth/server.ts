// src/lib/auth/server.ts — Server Component & Route Handler session reader
import { cookies } from 'next/headers';
import { SESSION_COOKIE_NAME, verifySessionToken } from './session';
import { findUserById, toPublicUser, type PublicUser } from './store';

export async function getCurrentUser(): Promise<PublicUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const payload = verifySessionToken(token);
  if (!payload) return null;

  const user = findUserById(payload.userId);
  return user ? toPublicUser(user) : null;
}
