// src/app/settings/page.tsx — Settings stub page
'use client';

import { Settings, Bell, Shield, CreditCard, Palette, Globe, User, ChevronRight } from 'lucide-react';
import clsx from 'clsx';

const settingsGroups = [
  {
    title: 'Account',
    icon: User,
    color: 'text-brand-cyan',
    items: [
      { label: 'Profile Information', description: 'Update your name, email, and avatar', badge: null },
      { label: 'Authentication', description: 'Manage passwords and two-factor auth via Clerk', badge: 'Clerk' },
      { label: 'API Keys', description: 'Generate and manage API access tokens', badge: null },
    ],
  },
  {
    title: 'Notifications',
    icon: Bell,
    color: 'text-brand-violet',
    items: [
      { label: 'Email Alerts', description: 'Revenue milestones, anomaly detection, weekly digest', badge: null },
      { label: 'In-App Notifications', description: 'Real-time alerts for large transactions', badge: null },
      { label: 'Slack Integration', description: 'Post KPI summaries to Slack channels', badge: 'Beta' },
    ],
  },
  {
    title: 'Security & Privacy',
    icon: Shield,
    color: 'text-brand-emerald',
    items: [
      { label: 'Data Encryption', description: 'AES-256 at rest, TLS 1.3 in transit', badge: 'Active' },
      { label: 'Audit Log', description: 'View all account activity and data access events', badge: null },
      { label: 'GDPR & Compliance', description: 'Data retention policies and export requests', badge: null },
    ],
  },
  {
    title: 'Billing',
    icon: CreditCard,
    color: 'text-brand-orange',
    items: [
      { label: 'Current Plan', description: 'Dettore Pro — $299/month', badge: 'Pro' },
      { label: 'Payment Method', description: 'Visa ending in 4242', badge: null },
      { label: 'Invoices & History', description: 'Download past invoices and receipts', badge: null },
    ],
  },
  {
    title: 'Appearance',
    icon: Palette,
    color: 'text-brand-sky',
    items: [
      { label: 'Theme', description: 'Dark mode is active (default)', badge: null },
      { label: 'Dashboard Layout', description: 'Customize widget positions and default views', badge: null },
      { label: 'Currency & Locale', description: 'USD, en-US (default)', badge: null },
    ],
  },
];

export default function SettingsPage() {
  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="page-title mb-1">Settings</h1>
        <p className="text-text-secondary text-sm">Manage your account, notifications, and platform preferences</p>
      </div>

      {/* Settings Groups */}
      {settingsGroups.map((group) => {
        const GroupIcon = group.icon;
        return (
          <div key={group.title} className="glass-card overflow-hidden">
            {/* Group Header */}
            <div className="flex items-center gap-3 px-6 py-4 border-b border-surface-border bg-surface/30">
              <GroupIcon size={16} className={group.color} />
              <h2 className="section-title text-base">{group.title}</h2>
            </div>

            {/* Items */}
            <div className="divide-y divide-surface-border">
              {group.items.map((item) => (
                <button
                  key={item.label}
                  className="w-full flex items-center gap-4 px-6 py-4 hover:bg-surface-hover transition-colors duration-150 text-left group"
                  id={`settings-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  <div className="flex-1">
                    <p className="text-sm font-medium text-text-primary group-hover:text-brand-cyan transition-colors">
                      {item.label}
                    </p>
                    <p className="text-xs text-text-muted mt-0.5">{item.description}</p>
                  </div>
                  {item.badge && (
                    <span className={clsx(
                      'text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0',
                      item.badge === 'Active' || item.badge === 'Pro'
                        ? 'bg-brand-emerald/15 text-brand-emerald'
                        : item.badge === 'Clerk'
                        ? 'bg-brand-violet/15 text-brand-violet'
                        : 'bg-brand-orange/15 text-brand-orange'
                    )}>
                      {item.badge}
                    </span>
                  )}
                  <ChevronRight size={15} className="text-text-muted group-hover:text-brand-cyan transition-colors flex-shrink-0" />
                </button>
              ))}
            </div>
          </div>
        );
      })}

      {/* Danger Zone */}
      <div className="glass-card p-6 border-brand-rose/20">
        <h2 className="font-display font-bold text-brand-rose text-base mb-4">Danger Zone</h2>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-text-primary">Delete Account</p>
            <p className="text-xs text-text-muted mt-0.5">Permanently delete your Dettore account and all associated data</p>
          </div>
          <button
            className="px-4 py-2 rounded-xl text-sm font-semibold text-brand-rose border border-brand-rose/30 hover:bg-brand-rose/10 transition-all duration-200"
            id="delete-account"
          >
            Delete Account
          </button>
        </div>
      </div>
    </div>
  );
}
