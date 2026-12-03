// src/app/(app)/layout.tsx — Workspace shell layout requiring an authenticated profile
import { redirect } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import { getCurrentUser } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/sign-in?next=/dashboard');
  }

  return (
    <div className="flex min-h-screen bg-[#0b0d14] text-[#eef0f5]">
      <Sidebar initialUser={user} />
      <main className="flex-1 md:ml-64 min-h-screen">
        <div className="px-4 sm:px-8 pt-16 md:pt-8 pb-8 max-w-7xl">
          {children}
        </div>
      </main>
    </div>
  );
}
