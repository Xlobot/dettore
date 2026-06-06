// src/app/integrations/page.tsx — Third-party integrations manager
'use client';

import { useState } from 'react';
import {
  Link2, RefreshCcw, CheckCircle2, XCircle, Loader2,
  ArrowUpRight, Shield, Activity, Database, Zap,
} from 'lucide-react';
import { integrations, transactions } from '@/lib/mockData';
import type { Integration } from '@/lib/mockData';
import clsx from 'clsx';

type IntegrationStatus = 'connected' | 'disconnected' | 'syncing';

const STATUS_CONFIG: Record<IntegrationStatus, { label: string; color: string; icon: React.ElementType }> = {
  connected: { label: 'Connected', color: 'text-brand-emerald', icon: CheckCircle2 },
  syncing: { label: 'Syncing…', color: 'text-brand-orange', icon: Loader2 },
  disconnected: { label: 'Disconnected', color: 'text-brand-rose', icon: XCircle },
};

function IntegrationCard({ integration, onConnect, onSync }: {
  integration: Integration & { status: IntegrationStatus };
  onConnect: (id: string) => void;
  onSync: (id: string) => void;
}) {
  const statusConf = STATUS_CONFIG[integration.status];
  const StatusIcon = statusConf.icon;

  return (
    <div className="glass-card p-6 flex flex-col gap-4 hover:scale-[1.01] transition-all duration-300">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl"
            style={{ background: `${integration.color}18`, border: `1px solid ${integration.color}40` }}
          >
            {integration.icon}
          </div>
          <div>
            <h3 className="font-display font-bold text-text-primary text-lg">{integration.name}</h3>
            <p className="text-xs text-text-muted mt-0.5">{integration.description}</p>
          </div>
        </div>
        <div className={clsx('flex items-center gap-1.5 text-xs font-semibold', statusConf.color)}>
          <StatusIcon
            size={14}
            className={integration.status === 'syncing' ? 'animate-spin' : ''}
          />
          {statusConf.label}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Records', value: integration.recordsSynced.toLocaleString(), icon: Database },
          { label: 'Last Sync', value: integration.lastSync, icon: RefreshCcw },
          { label: 'Status', value: integration.status === 'connected' ? 'Healthy' : integration.status === 'syncing' ? 'Active' : 'Offline', icon: Activity },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="bg-surface rounded-xl p-3 border border-surface-border">
              <div className="flex items-center gap-1.5 mb-1.5">
                <Icon size={11} className="text-text-muted" />
                <span className="text-[10px] text-text-muted font-medium uppercase tracking-wide">{stat.label}</span>
              </div>
              <p className="text-sm font-semibold text-text-primary">{stat.value}</p>
            </div>
          );
        })}
      </div>

      {/* Actions */}
      <div className="flex gap-3 mt-auto">
        {integration.status === 'disconnected' ? (
          <button
            onClick={() => onConnect(integration.id)}
            className="btn-primary flex-1 justify-center"
            id={`connect-${integration.id}`}
          >
            <Link2 size={14} />
            Connect {integration.name}
          </button>
        ) : (
          <>
            <button
              onClick={() => onSync(integration.id)}
              className="btn-ghost flex-1 justify-center"
              id={`sync-${integration.id}`}
              disabled={integration.status === 'syncing'}
            >
              <RefreshCcw size={14} className={integration.status === 'syncing' ? 'animate-spin' : ''} />
              {integration.status === 'syncing' ? 'Syncing…' : 'Sync Now'}
            </button>
            <button className="btn-ghost px-4" id={`settings-${integration.id}`}>
              <ArrowUpRight size={14} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default function IntegrationsPage() {
  const [statuses, setStatuses] = useState<Record<string, IntegrationStatus>>(
    Object.fromEntries(integrations.map((i) => [i.id, i.status as IntegrationStatus]))
  );

  const handleConnect = (id: string) => {
    setStatuses((prev) => ({ ...prev, [id]: 'syncing' }));
    setTimeout(() => setStatuses((prev) => ({ ...prev, [id]: 'connected' })), 2500);
  };

  const handleSync = (id: string) => {
    setStatuses((prev) => ({ ...prev, [id]: 'syncing' }));
    setTimeout(() => setStatuses((prev) => ({ ...prev, [id]: 'connected' })), 3000);
  };

  const connectedCount = Object.values(statuses).filter((s) => s === 'connected').length;

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="page-title mb-1">Integrations</h1>
          <p className="text-text-secondary text-sm">
            Manage your connected financial platforms and data sources
          </p>
        </div>
        <div className="glass-card px-4 py-3 flex items-center gap-3">
          <div className="text-right">
            <p className="font-display font-bold text-2xl text-brand-cyan">{connectedCount}/3</p>
            <p className="text-xs text-text-muted">platforms active</p>
          </div>
          <div className="w-10 h-10 rounded-full border-2 border-brand-cyan/30 flex items-center justify-center">
            <div className="w-3 h-3 rounded-full bg-brand-cyan animate-pulse-slow" />
          </div>
        </div>
      </div>

      {/* Security Banner */}
      <div className="flex items-center gap-3 px-5 py-4 rounded-2xl bg-brand-emerald/5 border border-brand-emerald/20">
        <Shield size={18} className="text-brand-emerald flex-shrink-0" />
        <div>
          <p className="text-sm font-semibold text-text-primary">Bank-grade Security</p>
          <p className="text-xs text-text-muted">All connections use OAuth 2.0 · 256-bit encryption · Read-only access by default · Powered by Clerk</p>
        </div>
        <div className="ml-auto flex items-center gap-2 text-xs text-brand-emerald font-semibold">
          <CheckCircle2 size={14} />
          Verified
        </div>
      </div>

      {/* Integration Cards */}
      <div className="grid grid-cols-3 gap-6" id="integrations-grid">
        {integrations.map((integration) => (
          <IntegrationCard
            key={integration.id}
            integration={{ ...integration, status: statuses[integration.id] }}
            onConnect={handleConnect}
            onSync={handleSync}
          />
        ))}
      </div>

      {/* Synced Transactions */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-2 mb-5">
          <Zap size={16} className="text-brand-cyan" />
          <h2 className="section-title">Live Transaction Feed</h2>
          <span className="ml-auto text-xs text-text-muted">Streaming from {connectedCount} sources</span>
        </div>
        <div className="space-y-2">
          {transactions.map((txn) => {
            const isConnected = statuses[txn.source.toLowerCase()] === 'connected' ||
              txn.source === 'Internal';
            return (
              <div
                key={txn.id}
                className={clsx(
                  'flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-150',
                  isConnected ? 'hover:bg-surface-hover' : 'opacity-40'
                )}
              >
                <div className="flex items-center gap-2 w-24 flex-shrink-0">
                  <span className={clsx(
                    'w-1.5 h-1.5 rounded-full flex-shrink-0',
                    txn.category === 'revenue' ? 'bg-brand-emerald' :
                    txn.category === 'refund' ? 'bg-brand-orange' : 'bg-brand-rose'
                  )} />
                  <span className="text-[10px] text-text-muted font-medium">{txn.source}</span>
                </div>
                <p className="text-sm text-text-primary flex-1 truncate">{txn.description}</p>
                <p className="text-xs text-text-muted flex-shrink-0">{txn.date}</p>
                <p className={clsx(
                  'text-sm font-semibold flex-shrink-0 w-24 text-right',
                  txn.amount > 0 ? 'text-brand-emerald' : 'text-brand-rose'
                )}>
                  {txn.amount > 0 ? '+' : ''}${Math.abs(txn.amount).toLocaleString()}
                </p>
                <span className={clsx(
                  'text-[10px] font-semibold px-2 py-0.5 rounded-full flex-shrink-0',
                  txn.status === 'completed' ? 'bg-brand-emerald/10 text-brand-emerald' :
                  txn.status === 'pending' ? 'bg-brand-orange/10 text-brand-orange' :
                  'bg-brand-rose/10 text-brand-rose'
                )}>
                  {txn.status}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
