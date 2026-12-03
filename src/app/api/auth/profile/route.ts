// src/app/api/auth/profile/route.ts — Updates the authenticated user's profile
import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/server';
import {
  getCookieSecurityOptions,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from '@/lib/auth/session';
import { updateUserProfile } from '@/lib/auth/store';

export const dynamic = 'force-dynamic';

export async function PATCH(req: NextRequest) {
  const current = await getCurrentUser();
  if (!current) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  let body: { name?: unknown; email?: unknown; role?: unknown };
  try {
    body = (await req.json()) as { name?: unknown; email?: unknown; role?: unknown };
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  try {
    const updated = updateUserProfile(current.id, {
      name: typeof body.name === 'string' ? body.name : undefined,
      email: typeof body.email === 'string' ? body.email : undefined,
      role: typeof body.role === 'string' ? body.role : undefined,
    });

    const token = signSessionToken(updated.id, updated.email);
    const res = NextResponse.json({ user: updated }, { status: 200 });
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
