// src/components/Sidebar.tsx — Unified Ink & Amber navigation sidebar with real session profile
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  TrendingUp,
  Link2,
  MessageSquareText,
  Settings,
  LogOut,
  ChevronRight,
  Menu,
  X,
} from 'lucide-react';
import clsx from 'clsx';
import type { PublicUser } from '@/lib/auth/store';

const navItems = [
  {
    label: 'Dashboard',
    href: '/dashboard',
    icon: LayoutDashboard,
    badge: null,
  },
  {
    label: 'P&L Forecast',
    href: '/pnl',
    icon: TrendingUp,
    badge: null,
  },
  {
    label: 'Integrations',
    href: '/integrations',
    icon: Link2,
    badge: '3',
  },
  {
    label: 'Ledger AI',
    href: '/chatbot',
    icon: MessageSquareText,
    badge: null,
  },
  {
    label: 'Settings',
    href: '/settings',
    icon: Settings,
    badge: null,
  },
];

export default function Sidebar({ initialUser }: { initialUser: PublicUser }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      router.push('/sign-in');
      router.refresh();
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setMobileOpen((prev) => !prev)}
        className="md:hidden fixed top-4 left-4 z-40 h-11 w-11 inline-flex items-center justify-center rounded-lg bg-[#11141c] border border-[rgba(238,240,245,0.08)] text-[#eef0f5] cursor-pointer"
        aria-label={mobileOpen ? 'Close navigation' : 'Open navigation'}
      >
        {mobileOpen ? <X size={18} strokeWidth={1.5} /> : <Menu size={18} strokeWidth={1.5} />}
      </button>

      {mobileOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black/60 z-20"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={clsx(
          'sidebar fixed left-0 top-0 h-full w-64 flex flex-col z-30 transition-transform duration-200',
          mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        )}
      >
        {/* Flat Brand Mark (matches LandingNav) */}
        <div className="px-5 h-16 border-b border-[rgba(238,240,245,0.08)] flex items-center justify-between">
          <Link href="/" onClick={() => setMobileOpen(false)} className="inline-flex items-center gap-2.5 text-[#eef0f5]">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="text-[#f59e0b]">
              <rect x="3" y="4" width="18" height="16" rx="3" stroke="currentColor" strokeWidth="1.5" />
              <path d="M7 15L10.5 11.5L13.5 14L17 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="text-[17px] font-medium tracking-[-0.01em]">Dettore</span>
          </Link>
          <span className="font-mono text-[11px] text-[#7a8296]">Ledger</span>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Workspace">
          <p className="px-3 mb-2 text-xs text-[#7a8296]">Workspace</p>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={clsx('nav-link group', isActive && 'active')}
              >
                <Icon
                  size={16}
                  strokeWidth={1.5}
                  aria-hidden="true"
                  className={clsx(
                    'transition-colors',
                    isActive ? 'text-[#f59e0b]' : 'text-[#7a8296] group-hover:text-[#eef0f5]'
                  )}
                />
                <span className="flex-1">{item.label}</span>
                {item.badge && (
                  <span className="font-mono text-[11px] text-[#7a8296]">{item.badge}</span>
                )}
                {isActive && <ChevronRight size={14} strokeWidth={1.5} className="text-[#7a8296]" aria-hidden="true" />}
              </Link>
            );
          })}
        </nav>

        {/* Connected Ledgers Status */}
        <div className="mx-3 mb-3 p-3 rounded-xl bg-[#11141c] border border-[rgba(238,240,245,0.08)]">
          <p className="text-xs text-[#7a8296] mb-2">Ledgers</p>
          <div className="space-y-1.5">
            {[
              { name: 'Shopify', color: '#4cc38a', status: 'Ready' },
              { name: 'Xero', color: '#f59e0b', status: 'Ready' },
              { name: 'QuickBooks', color: '#a3a9b8', status: 'Ready' },
            ].map((int) => (
              <div key={int.name} className="flex items-center gap-2 text-xs">
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: int.color }} />
                <span className="text-[#a3a9b8] flex-1">{int.name}</span>
                <span className="font-mono text-[11px] text-[#7a8296]">{int.status}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Authenticated Profile / Sign Out */}
        <div className="px-4 py-4 border-t border-[rgba(238,240,245,0.08)]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#1a1e28] border border-[rgba(238,240,245,0.08)] flex items-center justify-center font-mono text-xs font-medium text-[#f59e0b] flex-shrink-0">
              {initialUser.initials}
            </div>
            <Link
              href="/settings"
              onClick={() => setMobileOpen(false)}
              className="flex-1 min-w-0 group"
              title={`Signed in as ${initialUser.name} (${initialUser.id})`}
            >
              <p className="text-sm font-medium text-[#eef0f5] truncate group-hover:text-[#f59e0b] transition-colors">
                {initialUser.name}
              </p>
              <p className="text-xs text-[#7a8296] truncate">{initialUser.email}</p>
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="h-8 w-8 inline-flex items-center justify-center rounded-md text-[#7a8296] hover:text-[#e5484d] hover:bg-[#1a1e28] transition-colors cursor-pointer"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut size={15} strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
