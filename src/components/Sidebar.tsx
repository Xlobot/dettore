// src/components/Sidebar.tsx — Main navigation sidebar
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  TrendingUp,
  Link2,
  MessageSquareText,
  Settings,
  Zap,
  LogOut,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import clsx from 'clsx';

const navItems = [
  {
    label: 'Dashboard',
    href: '/',
    icon: LayoutDashboard,
    badge: null,
  },
  {
    label: 'P&L Forecast',
    href: '/pnl',
    icon: TrendingUp,
    badge: 'AI',
  },
  {
    label: 'Integrations',
    href: '/integrations',
    icon: Link2,
    badge: '3',
  },
  {
    label: 'AI Chatbot',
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

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="sidebar fixed left-0 top-0 h-full w-64 flex flex-col z-30">
      {/* Logo */}
      <div className="px-6 py-6 border-b border-surface-border">
        <Link href="/" className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-cyan to-brand-violet flex items-center justify-center shadow-glow-cyan">
            <Zap size={18} className="text-surface" />
          </div>
          <div>
            <span className="font-display font-bold text-lg text-text-primary">Dettore</span>
            <p className="text-[10px] text-text-muted font-medium tracking-wider uppercase">Finance AI</p>
          </div>
        </Link>
      </div>

      {/* AI Status Banner */}
      <div className="mx-4 mt-4 px-3 py-2.5 rounded-xl bg-brand-cyan/5 border border-brand-cyan/20 flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-brand-cyan animate-pulse-slow" />
        <span className="text-xs text-brand-cyan font-medium">AI Engine Active</span>
        <Sparkles size={12} className="ml-auto text-brand-cyan/60" />
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <p className="px-3 mb-2 text-[10px] font-semibold text-text-muted uppercase tracking-widest">
          Navigation
        </p>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={clsx(
                'nav-link group',
                isActive && 'active'
              )}
            >
              <Icon
                size={18}
                className={clsx(
                  'transition-colors',
                  isActive ? 'text-brand-cyan' : 'text-text-muted group-hover:text-text-secondary'
                )}
              />
              <span className="flex-1">{item.label}</span>
              {item.badge && (
                <span className={clsx(
                  'text-[10px] font-bold px-1.5 py-0.5 rounded-full',
                  item.badge === 'AI'
                    ? 'bg-brand-violet/20 text-brand-violet'
                    : 'bg-brand-cyan/15 text-brand-cyan'
                )}>
                  {item.badge}
                </span>
              )}
              {isActive && (
                <ChevronRight size={14} className="text-brand-cyan" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Integration Status */}
      <div className="mx-4 mb-4 p-3 rounded-xl bg-surface-card border border-surface-border">
        <p className="text-[10px] font-semibold text-text-muted uppercase tracking-widest mb-2">Integrations</p>
        <div className="space-y-1.5">
          {[
            { name: 'Shopify', color: '#96bf48', status: 'Live' },
            { name: 'Xero', color: '#13b5ea', status: 'Live' },
            { name: 'QuickBooks', color: '#2ca01c', status: 'Sync' },
          ].map((int) => (
            <div key={int.name} className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: int.color }} />
              <span className="text-xs text-text-secondary flex-1">{int.name}</span>
              <span className="text-[10px] text-text-muted">{int.status}</span>
            </div>
          ))}
        </div>
      </div>

      {/* User / Sign Out */}
      <div className="px-4 pb-5 border-t border-surface-border pt-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-brand-violet to-brand-cyan flex items-center justify-center text-sm font-bold text-white">
            CF
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-text-primary truncate">Demo User</p>
            <p className="text-xs text-text-muted truncate">demo@dettore.ai</p>
          </div>
          <button
            className="text-text-muted hover:text-brand-rose transition-colors"
            title="Sign out"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </aside>
  );
}
