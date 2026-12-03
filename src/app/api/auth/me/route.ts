// src/app/api/auth/me/route.ts — Returns the currently authenticated user profile
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getCurrentUser();
  return NextResponse.json(
    { user },
    {
      status: 200,
      headers: { 'Cache-Control': 'no-store' },
    }
  );
}
