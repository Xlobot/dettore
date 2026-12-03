// src/app/api/auth/login/route.ts — Authenticates email/password and sets HttpOnly signed session cookie
import { NextRequest, NextResponse } from 'next/server';
import {
  getCookieSecurityOptions,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from '@/lib/auth/session';
import { authenticateUser } from '@/lib/auth/store';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  let body: { email?: unknown; password?: unknown };
  try {
    body = (await req.json()) as { email?: unknown; password?: unknown };
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  if (typeof body.email !== 'string' || typeof body.password !== 'string') {
    return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
  }

  const user = authenticateUser(body.email, body.password);
  if (!user) {
    return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
  }

  const token = signSessionToken(user.id, user.email);
  const res = NextResponse.json({ user }, { status: 200 });
  res.cookies.set(
    SESSION_COOKIE_NAME,
    token,
    getCookieSecurityOptions(req.url, req.headers.get('x-forwarded-proto'))
  );
  return res;
}
