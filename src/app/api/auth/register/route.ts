// src/app/api/auth/register/route.ts — Creates a new user profile and starts a signed session
import { NextRequest, NextResponse } from 'next/server';
import {
  getCookieSecurityOptions,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from '@/lib/auth/session';
import { createUser } from '@/lib/auth/store';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  let body: { name?: unknown; email?: unknown; password?: unknown; role?: unknown };
  try {
    body = (await req.json()) as {
      name?: unknown;
      email?: unknown;
      password?: unknown;
      role?: unknown;
    };
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  if (
    typeof body.name !== 'string' ||
    typeof body.email !== 'string' ||
    typeof body.password !== 'string'
  ) {
    return NextResponse.json(
      { error: 'Name, email, and password are required.' },
      { status: 400 }
    );
  }

  try {
    const user = createUser({
      name: body.name,
      email: body.email,
      password: body.password,
      role: typeof body.role === 'string' ? body.role : undefined,
    });
    const token = signSessionToken(user.id, user.email);
    const res = NextResponse.json({ user }, { status: 201 });
    res.cookies.set(
      SESSION_COOKIE_NAME,
      token,
      getCookieSecurityOptions(req.url, req.headers.get('x-forwarded-proto'))
    );
    return res;
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
}
