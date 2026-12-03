// src/components/landing/LandingNav.tsx — Quiet top navigation bar for the landing page
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import type { PublicUser } from '@/lib/auth/store';

const NAV_LINKS = [
  { label: 'Workbench', href: '#workbench' },
  { label: 'Ledger AI', href: '#assistant' },
  { label: 'Security', href: '#security' },
];

export default function LandingNav({ initialUser = null }: { initialUser?: PublicUser | null }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-[rgba(238,240,245,0.08)] bg-[#0b0d14]/90 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between px-4 sm:px-8">
        {/* Flat mark + wordmark */}
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 text-[#eef0f5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b] rounded-md"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="text-[#f59e0b]"
          >
            <rect x="3" y="4" width="18" height="16" rx="3" stroke="currentColor" strokeWidth="1.5" />
            <path d="M7 15L10.5 11.5L13.5 14L17 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="text-[17px] font-medium tracking-[-0.01em]">Dettore</span>
        </Link>

        {/* Desktop links */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-6">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm text-[#a3a9b8] hover:text-[#eef0f5] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b] rounded px-1 py-1"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Desktop actions */}
        <div className="hidden md:flex items-center gap-4">
          {initialUser ? (
            <Link
              href="/settings"
              className="inline-flex items-center gap-2 text-sm text-[#a3a9b8] hover:text-[#eef0f5] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b] rounded px-1.5 py-1"
            >
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#1a1e28] border border-[rgba(238,240,245,0.08)] font-mono text-[11px] text-[#f59e0b]">
                {initialUser.initials}
              </span>
              <span>{initialUser.name}</span>
            </Link>
          ) : (
            <Link
              href="/sign-in"
              className="text-sm text-[#a3a9b8] hover:text-[#eef0f5] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b] rounded px-1 py-1"
            >
              Sign in
            </Link>
          )}
          <Link
            href={initialUser ? '/dashboard' : '/sign-in?next=/dashboard'}
            className="inline-flex h-9 items-center justify-center rounded-lg bg-[#eef0f5] px-4 text-sm font-medium text-[#0b0d14] hover:bg-[#ffffff] active:scale-[0.98] transition-[background-color,transform] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b]"
          >
            Open dashboard
          </Link>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="landing-mobile-menu"
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          className="md:hidden inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[rgba(238,240,245,0.08)] bg-[#11141c] text-[#eef0f5] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b]"
        >
          {mobileOpen ? <X size={18} strokeWidth={1.5} aria-hidden="true" /> : <Menu size={18} strokeWidth={1.5} aria-hidden="true" />}
        </button>
      </div>

      {/* Mobile menu panel */}
      {mobileOpen && (
        <div
          id="landing-mobile-menu"
          className="md:hidden border-b border-[rgba(238,240,245,0.08)] bg-[#0b0d14] px-4 py-4 space-y-2"
        >
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="flex h-11 items-center rounded-lg px-3 text-sm text-[#a3a9b8] hover:bg-[#1a1e28] hover:text-[#eef0f5] transition-colors duration-150"
            >
              {item.label}
            </a>
          ))}
          <div className="pt-2 flex flex-col gap-2 border-t border-[rgba(238,240,245,0.08)]">
            <Link
              href={initialUser ? '/settings' : '/sign-in'}
              onClick={() => setMobileOpen(false)}
              className="flex h-11 items-center justify-center rounded-lg border border-[rgba(238,240,245,0.08)] bg-[#11141c] text-sm text-[#eef0f5]"
            >
              {initialUser ? `${initialUser.name} · Profile` : 'Sign in'}
            </Link>
            <Link
              href={initialUser ? '/dashboard' : '/sign-in?next=/dashboard'}
              onClick={() => setMobileOpen(false)}
              className="flex h-11 items-center justify-center rounded-lg bg-[#f59e0b] text-sm font-medium text-[#0b0d14]"
            >
              Open dashboard
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
