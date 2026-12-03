// src/app/(app)/settings/page.tsx — Real profile editor & account settings (unified Ink & Amber UI)
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, Shield, CreditCard, Palette, User, ChevronRight, CheckCircle2, AlertCircle } from 'lucide-react';
import clsx from 'clsx';
import type { PublicUser } from '@/lib/auth/store';

const settingsGroups = [
  {
    title: 'Notifications',
    icon: Bell,
    items: [
      { label: 'Email alerts', description: 'Revenue milestones, anomaly detection, weekly digest', badge: null },
      { label: 'In-app notifications', description: 'Real-time alerts for large transactions', badge: null },
      { label: 'Slack integration', description: 'Post KPI summaries to Slack channels', badge: 'Beta' },
    ],
  },
  {
    title: 'Security & privacy',
    icon: Shield,
    items: [
      { label: 'Data encryption', description: 'AES-256-GCM token encryption at rest, TLS 1.3 in transit', badge: 'Active' },
      { label: 'Audit log', description: 'View all account activity and data access events', badge: null },
      { label: 'GDPR & compliance', description: 'Data retention policies and export requests', badge: null },
    ],
  },
  {
    title: 'Billing',
    icon: CreditCard,
    items: [
      { label: 'Current plan', description: 'Growth Plan — $159/month (annual)', badge: 'Growth' },
      { label: 'Payment method', description: 'Corporate card ending in 4242', badge: null },
      { label: 'Invoices & history', description: 'Download past invoices and receipts', badge: null },
    ],
  },
  {
    title: 'Appearance',
    icon: Palette,
    items: [
      { label: 'Theme', description: 'Ink dark theme active', badge: null },
      { label: 'Currency & locale', description: 'USD, en-US', badge: null },
    ],
  },
];

export default function SettingsPage() {
  const router = useRouter();
  const [user, setUser] = useState<PublicUser | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [selectedItem, setSelectedItem] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/auth/me', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data: { user?: PublicUser | null }) => {
        if (data.user) {
          setUser(data.user);
          setName(data.user.name);
          setEmail(data.user.email);
          setRole(data.user.role);
        }
      })
      .catch(() => {});
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    setSaving(true);

    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, role }),
      });
      const data = (await res.json()) as { user?: PublicUser; error?: string };
      if (!res.ok || !data.user) {
        setStatusMsg({ type: 'error', text: data.error || 'Failed to update profile.' });
        setSaving(false);
        return;
      }

      setUser(data.user);
      setStatusMsg({ type: 'success', text: `Profile saved for ${data.user.name} (${data.user.id}).` });
      setSaving(false);
      router.refresh();
    } catch {
      setStatusMsg({ type: 'error', text: 'Network error while saving profile.' });
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="font-mono text-xs text-[#f59e0b] mb-1">Account &amp; preferences</p>
        <h1 className="page-title mb-1">Settings</h1>
        <p className="text-[#a3a9b8] text-sm">Manage your signed-in profile, security, and workspace configuration</p>
      </div>

      {/* Real Profile Section */}
      <section className="glass-card overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-[rgba(238,240,245,0.08)] bg-[#0b0d14]/40">
          <div className="flex items-center gap-2.5">
            <User size={16} strokeWidth={1.5} className="text-[#f59e0b]" aria-hidden="true" />
            <h2 className="section-title text-base">Signed-in profile</h2>
          </div>
          {user && (
            <span className="font-mono text-xs text-[#7a8296]">ID: {user.id}</span>
          )}
        </div>

        <form onSubmit={handleSaveProfile} className="p-6 space-y-5">
          {statusMsg && (
            <div
              className={clsx(
                'flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-xs',
                statusMsg.type === 'success'
                  ? 'border-[#4cc38a]/30 bg-[#4cc38a]/10 text-[#4cc38a]'
                  : 'border-[#e5484d]/30 bg-[#e5484d]/10 text-[#e5484d]'
              )}
            >
              {statusMsg.type === 'success' ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
              <span>{statusMsg.text}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="profile-name" className="text-xs text-[#a3a9b8] block">
                Full name
              </label>
              <input
                id="profile-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input-field"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="profile-email" className="text-xs text-[#a3a9b8] block">
                Email
              </label>
              <input
                id="profile-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-field"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="profile-role" className="text-xs text-[#a3a9b8] block">
                Role
              </label>
              <input
                id="profile-role"
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="input-field"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 pt-2">
            <span className="font-mono text-xs text-[#7a8296]">
              Session active · HttpOnly HMAC cookie
            </span>
            <button type="submit" disabled={saving || !user} className="btn-primary disabled:opacity-50">
              {saving ? 'Saving…' : 'Save profile'}
            </button>
          </div>
        </form>
      </section>

      {selectedItem && (
        <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#11141c] border border-[#f59e0b]/40 text-xs text-[#eef0f5]">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={14} className="text-[#4cc38a]" />
            <span>
              <strong>{selectedItem}</strong> — Active in current workspace configuration.
            </span>
          </div>
          <button type="button" onClick={() => setSelectedItem(null)} className="text-[#f59e0b] underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* Settings Groups */}
      {settingsGroups.map((group) => {
        const GroupIcon = group.icon;
        return (
          <div key={group.title} className="glass-card overflow-hidden">
            <div className="flex items-center gap-2.5 px-6 py-4 border-b border-[rgba(238,240,245,0.08)] bg-[#0b0d14]/40">
              <GroupIcon size={16} strokeWidth={1.5} className="text-[#a3a9b8]" aria-hidden="true" />
              <h2 className="section-title text-base">{group.title}</h2>
            </div>

            <div className="divide-y divide-[rgba(238,240,245,0.08)]">
              {group.items.map((item) => (
                <button
                  type="button"
                  key={item.label}
                  onClick={() => setSelectedItem(item.label)}
                  className="w-full flex items-center gap-4 px-6 py-4 hover:bg-[#1a1e28]/60 transition-colors duration-150 text-left group cursor-pointer"
                  id={`settings-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  <div className="flex-1">
                    <p className="text-sm font-medium text-[#eef0f5] group-hover:text-[#f59e0b] transition-colors">
                      {item.label}
                    </p>
                    <p className="text-xs text-[#7a8296] mt-0.5">{item.description}</p>
                  </div>
                  {item.badge && (
                    <span className={clsx(
                      'font-mono text-[11px] px-2 py-0.5 rounded-md flex-shrink-0',
                      item.badge === 'Active' || item.badge === 'Growth'
                        ? 'bg-[#4cc38a]/15 text-[#4cc38a]'
                        : 'bg-[#f59e0b]/15 text-[#f59e0b]'
                    )}>
                      {item.badge}
                    </span>
                  )}
                  <ChevronRight size={15} strokeWidth={1.5} className="text-[#7a8296] group-hover:text-[#eef0f5] transition-colors flex-shrink-0" />
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
