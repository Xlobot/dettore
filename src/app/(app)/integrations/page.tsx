// src/app/(app)/integrations/page.tsx — Guided OAuth & live sync integrations manager
'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Link2,
  RefreshCcw,
  CheckCircle2,
  XCircle,
  Loader2,
  ArrowUpRight,
  Shield,
  Activity,
  Database,
  Zap,
  Unplug,
  AlertCircle,
} from 'lucide-react';
import { integrations as fallbackIntegrations, transactions as fallbackTransactions } from '@/lib/mockData';
import type { Integration, Transaction } from '@/lib/mockData';
import clsx from 'clsx';

type IntegrationStatus = 'connected' | 'disconnected' | 'syncing';

interface ApiConnection extends Integration {
  mode?: 'oauth' | 'custom_token' | 'demo';
  accountLabel?: string | null;
}

interface ProviderReadiness {
  id: 'shopify' | 'xero' | 'quickbooks';
  name: string;
  configured: boolean;
  supportsCustomToken: boolean;
  missingEnvVars: string[];
  requiresShopDomain: boolean;
}

const STATUS_CONFIG: Record<IntegrationStatus, { label: string; color: string; icon: React.ElementType }> = {
  connected: { label: 'Connected', color: 'text-brand-emerald', icon: CheckCircle2 },
  syncing: { label: 'Syncing…', color: 'text-brand-orange', icon: Loader2 },
  disconnected: { label: 'Disconnected', color: 'text-brand-rose', icon: XCircle },
};

function IntegrationCard({
  integration,
  readiness,
  shopDomain,
  onShopDomainChange,
  onConnect,
  onSync,
  onDisconnect,
  origin,
}: {
  integration: ApiConnection;
  readiness?: ProviderReadiness;
  shopDomain: string;
  onShopDomainChange: (value: string) => void;
  onConnect: (id: string) => void;
  onSync: (id: string) => void;
  onDisconnect: (id: string) => void;
  origin: string;
}) {
  const statusConf = STATUS_CONFIG[integration.status];
  const StatusIcon = statusConf.icon;
  const isShopify = integration.id === 'shopify';
  const isConfigured = readiness?.configured ?? false;

  return (
    <div className="glass-card p-6 flex flex-col gap-4 transition-colors duration-200">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl flex items-center justify-center font-mono text-xs font-medium flex-shrink-0 bg-[#1a1e28] border border-[rgba(238,240,245,0.08)] text-[#eef0f5]">
            {integration.icon}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-display font-bold text-text-primary text-lg">{integration.name}</h3>
              <span
                className={clsx(
                  'text-[10px] font-mono px-2 py-0.5 rounded-full border',
                  isConfigured
                    ? 'border-brand-emerald/30 bg-brand-emerald/10 text-brand-emerald'
                    : 'border-surface-border bg-surface text-text-muted'
                )}
              >
                {isConfigured ? 'OAuth Ready' : 'Demo Mode'}
              </span>
            </div>
            <p className="text-xs text-text-muted mt-0.5">{integration.description}</p>
          </div>
        </div>
        <div className={clsx('flex items-center gap-1.5 text-xs font-semibold flex-shrink-0', statusConf.color)}>
          <StatusIcon size={14} className={integration.status === 'syncing' ? 'animate-spin' : ''} />
          {statusConf.label}
        </div>
      </div>

      {/* Connected Account / Setup Info */}
      {integration.accountLabel && integration.status === 'connected' && (
        <div className="rounded-xl bg-surface px-3 py-2 border border-surface-border flex items-center justify-between text-xs">
          <span className="text-text-muted">Workspace</span>
          <span className="font-mono text-text-primary truncate max-w-[180px]">{integration.accountLabel}</span>
        </div>
      )}

      {/* Shopify store domain input when disconnected or reconnecting */}
      {isShopify && integration.status === 'disconnected' && (
        <div className="space-y-1.5">
          <label htmlFor="shopify-domain-input" className="text-xs text-text-secondary block">
            Shopify store domain
          </label>
          <input
            id="shopify-domain-input"
            type="text"
            value={shopDomain}
            onChange={(e) => onShopDomainChange(e.target.value)}
            placeholder="your-store.myshopify.com"
            className="input-field py-2 text-xs font-mono"
          />
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Records', value: integration.recordsSynced.toLocaleString(), icon: Database },
          { label: 'Last Sync', value: integration.lastSync, icon: RefreshCcw },
          {
            label: 'Mode',
            value:
              integration.status === 'disconnected'
                ? 'Offline'
                : integration.mode === 'oauth'
                  ? 'OAuth'
                  : integration.mode === 'custom_token'
                    ? 'Token'
                    : 'Demo',
            icon: Activity,
          },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="bg-surface rounded-xl p-3 border border-surface-border">
              <div className="flex items-center gap-1.5 mb-1.5">
                <Icon size={11} className="text-text-muted" />
                <span className="text-[10px] text-text-muted font-medium uppercase tracking-wide">{stat.label}</span>
              </div>
              <p className="text-sm font-semibold text-text-primary truncate">{stat.value}</p>
            </div>
          );
        })}
      </div>

      {/* OAuth Setup Hint when env vars are missing */}
      {!isConfigured && readiness && (
        <p className="text-[11px] text-text-muted leading-relaxed">
          Set <span className="font-mono text-text-secondary">{readiness.missingEnvVars.join(', ')}</span> in{' '}
          <span className="font-mono text-text-secondary">.env.local</span> with callback{' '}
          <span className="font-mono text-text-secondary break-all">
            {origin}/api/integrations/{integration.id}/callback
          </span>{' '}
          for live OAuth, or connect in Demo Mode.
        </p>
      )}

      {/* Actions */}
      <div className="flex gap-2 mt-auto">
        {integration.status === 'disconnected' ? (
          <button
            type="button"
            onClick={() => onConnect(integration.id)}
            className="btn-primary flex-1 justify-center"
            id={`connect-${integration.id}`}
          >
            <Link2 size={14} />
            {isConfigured ? `Connect ${integration.name}` : `Connect ${integration.name} (Demo)`}
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={() => onSync(integration.id)}
              className="btn-ghost flex-1 justify-center"
              id={`sync-${integration.id}`}
              disabled={integration.status === 'syncing'}
            >
              <RefreshCcw size={14} className={integration.status === 'syncing' ? 'animate-spin' : ''} />
              {integration.status === 'syncing' ? 'Syncing…' : 'Sync Now'}
            </button>
            <button
              type="button"
              onClick={() => onDisconnect(integration.id)}
              className="btn-ghost px-3 text-text-muted hover:text-brand-rose"
              id={`disconnect-${integration.id}`}
              title={`Disconnect ${integration.name}`}
              aria-label={`Disconnect ${integration.name}`}
            >
              <Unplug size={14} />
            </button>
            <Link
              href="/settings"
              className="btn-ghost px-3"
              id={`settings-${integration.id}`}
              aria-label={`${integration.name} settings`}
            >
              <ArrowUpRight size={14} />
            </Link>
          </>
        )}
      </div>
    </div>
  );
}

export default function IntegrationsPage() {
  const [items, setItems] = useState<ApiConnection[]>(() =>
    fallbackIntegrations.map((i) => ({ ...i, status: i.id === 'quickbooks' ? 'connected' : i.status }))
  );
  const [readiness, setReadiness] = useState<Record<string, ProviderReadiness>>({});
  const [feedTransactions, setFeedTransactions] = useState<Transaction[]>(fallbackTransactions);
  const [shopDomain, setShopDomain] = useState('demo-store.myshopify.com');
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [origin, setOrigin] = useState('http://localhost:3000');

  const fetchState = useCallback(async () => {
    try {
      const res = await fetch('/api/integrations', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as {
        connections?: ApiConnection[];
        readiness?: Record<string, ProviderReadiness>;
        transactions?: Transaction[];
      };
      if (data.connections) setItems(data.connections);
      if (data.readiness) setReadiness(data.readiness);
      if (data.transactions) setFeedTransactions(data.transactions);
    } catch {
      // Keep fallback data if offline
    }
  }, []);

  useEffect(() => {
    setOrigin(window.location.origin);
    const params = new URLSearchParams(window.location.search);
    const connected = params.get('connected');
    const mode = params.get('mode');
    const err = params.get('error');
    if (connected) {
      setBanner({
        type: 'success',
        text: `${connected.charAt(0).toUpperCase() + connected.slice(1)} connected${mode === 'demo' ? ' in demo mode' : ' and synced'}.`,
      });
    } else if (err) {
      setBanner({ type: 'error', text: err });
    }
    fetchState();
  }, [fetchState]);

  const handleConnect = (id: string) => {
    const providerConf = readiness[id];
    const query = new URLSearchParams();

    if (id === 'shopify') {
      const cleaned = shopDomain.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
      if (!/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(cleaned)) {
        setBanner({
          type: 'error',
          text: 'Enter a valid Shopify domain ending in .myshopify.com (e.g. my-store.myshopify.com).',
        });
        return;
      }
      query.set('shop', cleaned);
    }

    if (!providerConf?.configured) {
      query.set('demo', '1');
    }

    window.location.assign(`/api/integrations/${id}/connect?${query.toString()}`);
  };

  const handleSync = async (id: string) => {
    setBanner(null);
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: 'syncing', lastSync: 'In progress...' } : item))
    );

    try {
      const res = await fetch(`/api/integrations/${id}/sync`, { method: 'POST' });
      const data = (await res.json()) as {
        error?: string;
        connections?: ApiConnection[];
        transactions?: Transaction[];
        syncedCount?: number;
      };
      if (!res.ok) {
        setBanner({ type: 'error', text: data.error || `Failed to sync ${id}.` });
        await fetchState();
        return;
      }
      if (data.connections) setItems(data.connections);
      if (data.transactions) setFeedTransactions(data.transactions);
      setBanner({
        type: 'success',
        text: `Synced ${data.syncedCount ?? 0} records from ${id}.`,
      });
    } catch {
      setBanner({ type: 'error', text: `Network error while syncing ${id}.` });
      await fetchState();
    }
  };

  const handleDisconnect = async (id: string) => {
    setBanner(null);
    try {
      const res = await fetch(`/api/integrations/${id}/disconnect`, { method: 'POST' });
      const data = (await res.json()) as {
        connections?: ApiConnection[];
        transactions?: Transaction[];
      };
      if (data.connections) setItems(data.connections);
      if (data.transactions) setFeedTransactions(data.transactions);
      setBanner({ type: 'success', text: `Disconnected ${id}.` });
    } catch {
      setBanner({ type: 'error', text: `Failed to disconnect ${id}.` });
    }
  };

  const statuses = Object.fromEntries(items.map((i) => [i.id, i.status])) as Record<string, IntegrationStatus>;
  const connectedCount = items.filter((item) => item.status === 'connected').length;

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="page-title mb-1">Integrations</h1>
          <p className="text-text-secondary text-sm">
            Connect Shopify, Xero, and QuickBooks via OAuth 2.0 or test immediately in Demo Mode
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

      {banner && (
        <div
          className={clsx(
            'flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-xs',
            banner.type === 'success'
              ? 'bg-brand-emerald/10 border-brand-emerald/30 text-brand-emerald'
              : 'bg-brand-rose/10 border-brand-rose/30 text-brand-rose'
          )}
        >
          <div className="flex items-center gap-2">
            {banner.type === 'success' ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
            <span>{banner.text}</span>
          </div>
          <button type="button" onClick={() => setBanner(null)} className="underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Security Banner */}
      <div className="flex flex-wrap items-center gap-3 px-5 py-4 rounded-2xl bg-brand-emerald/5 border border-brand-emerald/20">
        <Shield size={18} className="text-brand-emerald flex-shrink-0" />
        <div>
          <p className="text-sm font-semibold text-text-primary">Bank-grade Security</p>
          <p className="text-xs text-text-muted">
            OAuth 2.0 CSRF state + HMAC verification · AES-256-GCM encrypted token storage · Read-only ledger scopes
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2 text-xs text-brand-emerald font-semibold">
          <CheckCircle2 size={14} />
          Verified
        </div>
      </div>

      {/* Integration Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" id="integrations-grid">
        {items.map((integration) => (
          <IntegrationCard
            key={integration.id}
            integration={integration}
            readiness={readiness[integration.id]}
            shopDomain={shopDomain}
            onShopDomainChange={setShopDomain}
            onConnect={handleConnect}
            onSync={handleSync}
            onDisconnect={handleDisconnect}
            origin={origin}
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
          {feedTransactions.map((txn) => {
            const isConnected =
              statuses[txn.source.toLowerCase()] === 'connected' || txn.source === 'Internal';
            return (
              <div
                key={txn.id}
                className={clsx(
                  'flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-150',
                  isConnected ? 'hover:bg-surface-hover' : 'opacity-40'
                )}
              >
                <div className="flex items-center gap-2 w-24 flex-shrink-0">
                  <span
                    className={clsx(
                      'w-1.5 h-1.5 rounded-full flex-shrink-0',
                      txn.category === 'revenue'
                        ? 'bg-brand-emerald'
                        : txn.category === 'refund'
                          ? 'bg-brand-orange'
                          : 'bg-brand-rose'
                    )}
                  />
                  <span className="text-[10px] text-text-muted font-medium">{txn.source}</span>
                </div>
                <p className="text-sm text-text-primary flex-1 truncate">{txn.description}</p>
                <p className="text-xs text-text-muted flex-shrink-0">{txn.date}</p>
                <p
                  className={clsx(
                    'text-sm font-semibold flex-shrink-0 w-24 text-right',
                    txn.amount > 0 ? 'text-brand-emerald' : 'text-brand-rose'
                  )}
                >
                  {txn.amount > 0 ? '+' : ''}${Math.abs(txn.amount).toLocaleString()}
                </p>
                <span
                  className={clsx(
                    'text-[10px] font-semibold px-2 py-0.5 rounded-full flex-shrink-0',
                    txn.status === 'completed'
                      ? 'bg-brand-emerald/10 text-brand-emerald'
                      : txn.status === 'pending'
                        ? 'bg-brand-orange/10 text-brand-orange'
                        : 'bg-brand-rose/10 text-brand-rose'
                  )}
                >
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
