// src/lib/integrations/store.ts — Persistent integration & normalized ledger store
import fs from 'fs';
import path from 'path';
import {
  integrations as defaultIntegrations,
  transactions as defaultTransactions,
  monthlyData as defaultMonthlyData,
  kpiData as defaultKpis,
  financialSummary as defaultSummary,
  type Integration,
  type Transaction,
} from '@/lib/mockData';
import { encryptToken, decryptToken } from './crypto';

export type ProviderId = 'shopify' | 'xero' | 'quickbooks';
export type ConnectionMode = 'oauth' | 'custom_token' | 'demo';

export interface StoredConnection {
  id: ProviderId;
  name: 'Shopify' | 'Xero' | 'QuickBooks';
  status: 'connected' | 'disconnected' | 'syncing';
  mode: ConnectionMode;
  accountLabel: string | null;
  tenantId: string | null; // Xero tenantId or QuickBooks realmId
  encryptedAccessToken: string | null;
  encryptedRefreshToken: string | null;
  expiresAt: string | null;
  scopes: string[];
  lastSync: string;
  lastSyncAt: string | null;
  recordsSynced: number;
  icon: string;
  color: string;
  description: string;
}

interface PersistedState {
  connections: Record<ProviderId, StoredConnection>;
  syncedTransactions: Record<ProviderId, Transaction[]>;
}

const DEFAULT_STORE_PATH = path.join(process.cwd(), '.data', 'integrations.json');

function getStorePath(): string {
  return process.env.INTEGRATIONS_STORE_PATH || DEFAULT_STORE_PATH;
}

function buildInitialState(): PersistedState {
  const byId = Object.fromEntries(defaultIntegrations.map((i) => [i.id, i]));
  const makeConn = (id: ProviderId, status: 'connected' | 'disconnected'): StoredConnection => {
    const meta = byId[id];
    return {
      id,
      name: meta.name,
      status,
      mode: 'demo',
      accountLabel: status === 'connected' ? `${meta.name} Demo Workspace` : null,
      tenantId: null,
      encryptedAccessToken: null,
      encryptedRefreshToken: null,
      expiresAt: null,
      scopes: [],
      lastSync: status === 'connected' ? meta.lastSync : 'Never',
      lastSyncAt: status === 'connected' ? new Date().toISOString() : null,
      recordsSynced: meta.recordsSynced,
      icon: meta.icon,
      color: meta.color,
      description: meta.description,
    };
  };

  return {
    connections: {
      shopify: makeConn('shopify', 'connected'),
      xero: makeConn('xero', 'connected'),
      quickbooks: makeConn('quickbooks', 'connected'),
    },
    syncedTransactions: {
      shopify: [],
      xero: [],
      quickbooks: [],
    },
  };
}

function readState(): PersistedState {
  const storePath = getStorePath();
  try {
    if (fs.existsSync(storePath)) {
      const raw = fs.readFileSync(storePath, 'utf8');
      const parsed = JSON.parse(raw) as PersistedState;
      if (parsed?.connections?.shopify && parsed?.connections?.xero && parsed?.connections?.quickbooks) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('[Integrations Store] Failed to read store file, using defaults:', (err as Error).message);
  }
  return buildInitialState();
}

function writeState(state: PersistedState): void {
  const storePath = getStorePath();
  const dir = path.dirname(storePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(storePath, JSON.stringify(state, null, 2), 'utf8');
}

export function listPublicConnections(): Array<
  Integration & {
    mode: ConnectionMode;
    accountLabel: string | null;
    lastSyncAt: string | null;
  }
> {
  const state = readState();
  return (['shopify', 'xero', 'quickbooks'] as ProviderId[]).map((id) => {
    const c = state.connections[id];
    return {
      id: c.id,
      name: c.name,
      status: c.status,
      lastSync: c.lastSync,
      recordsSynced: c.recordsSynced,
      icon: c.icon,
      color: c.color,
      description: c.description,
      mode: c.mode,
      accountLabel: c.accountLabel,
      lastSyncAt: c.lastSyncAt,
    };
  });
}

export function getStoredConnection(id: ProviderId): StoredConnection {
  return readState().connections[id];
}

export function getDecryptedTokens(id: ProviderId): {
  accessToken: string | null;
  refreshToken: string | null;
} {
  const conn = getStoredConnection(id);
  return {
    accessToken: conn.encryptedAccessToken ? decryptToken(conn.encryptedAccessToken) : null,
    refreshToken: conn.encryptedRefreshToken ? decryptToken(conn.encryptedRefreshToken) : null,
  };
}

export function saveConnection(
  id: ProviderId,
  update: {
    status: 'connected' | 'disconnected' | 'syncing';
    mode: ConnectionMode;
    accountLabel: string | null;
    tenantId?: string | null;
    accessToken?: string | null;
    refreshToken?: string | null;
    expiresInSeconds?: number | null;
    scopes?: string[];
    recordsSynced?: number;
    lastSync?: string;
  }
): StoredConnection {
  const state = readState();
  const current = state.connections[id];
  const nowIso = new Date().toISOString();

  const next: StoredConnection = {
    ...current,
    status: update.status,
    mode: update.mode,
    accountLabel: update.accountLabel,
    tenantId: update.tenantId !== undefined ? update.tenantId : current.tenantId,
    encryptedAccessToken:
      update.accessToken !== undefined
        ? update.accessToken
          ? encryptToken(update.accessToken)
          : null
        : current.encryptedAccessToken,
    encryptedRefreshToken:
      update.refreshToken !== undefined
        ? update.refreshToken
          ? encryptToken(update.refreshToken)
          : null
        : current.encryptedRefreshToken,
    expiresAt:
      typeof update.expiresInSeconds === 'number'
        ? new Date(Date.now() + update.expiresInSeconds * 1000).toISOString()
        : current.expiresAt,
    scopes: update.scopes ?? current.scopes,
    lastSync: update.lastSync ?? (update.status === 'connected' ? 'Just now' : current.lastSync),
    lastSyncAt: update.status === 'connected' ? nowIso : current.lastSyncAt,
    recordsSynced: update.recordsSynced ?? current.recordsSynced,
  };

  state.connections[id] = next;
  writeState(state);
  return next;
}

export function disconnectProvider(id: ProviderId): StoredConnection {
  const state = readState();
  const current = state.connections[id];
  state.connections[id] = {
    ...current,
    status: 'disconnected',
    mode: 'demo',
    accountLabel: null,
    tenantId: null,
    encryptedAccessToken: null,
    encryptedRefreshToken: null,
    expiresAt: null,
    scopes: [],
    lastSync: 'Disconnected',
  };
  state.syncedTransactions[id] = [];
  writeState(state);
  return state.connections[id];
}

export function disconnectShopByDomain(shopDomain: string): boolean {
  const state = readState();
  if (state.connections.shopify.accountLabel === shopDomain) {
    disconnectProvider('shopify');
    return true;
  }
  return false;
}

export function saveSyncedTransactions(id: ProviderId, txns: Transaction[]): void {
  const state = readState();
  state.syncedTransactions[id] = txns;
  const conn = state.connections[id];
  state.connections[id] = {
    ...conn,
    status: 'connected',
    lastSync: 'Just now',
    lastSyncAt: new Date().toISOString(),
    recordsSynced: txns.length > 0 ? txns.length : conn.recordsSynced + 12,
  };
  writeState(state);
}

export function appendWebhookTransaction(id: ProviderId, txn: Transaction): void {
  const state = readState();
  const existing = state.syncedTransactions[id].filter((t) => t.id !== txn.id);
  state.syncedTransactions[id] = [txn, ...existing].slice(0, 100);
  state.connections[id] = {
    ...state.connections[id],
    lastSync: 'Just now',
    lastSyncAt: new Date().toISOString(),
    recordsSynced: state.connections[id].recordsSynced + 1,
  };
  writeState(state);
}

export function getLedgerSnapshot() {
  const state = readState();
  const liveTxns: Transaction[] = [
    ...state.syncedTransactions.shopify,
    ...state.syncedTransactions.xero,
    ...state.syncedTransactions.quickbooks,
  ];

  // Merge live synced transactions first, then filter demo transactions to connected sources
  const connectedNames = new Set(
    (['shopify', 'xero', 'quickbooks'] as ProviderId[])
      .filter((id) => state.connections[id].status === 'connected')
      .map((id) => state.connections[id].name)
  );

  const demoTxns = defaultTransactions.filter(
    (t) => t.source === 'Internal' || connectedNames.has(t.source as 'Shopify' | 'Xero' | 'QuickBooks')
  );

  const merged = (liveTxns.length > 0 ? [...liveTxns, ...demoTxns] : defaultTransactions).sort((a, b) =>
    b.date.localeCompare(a.date)
  );

  return {
    connections: listPublicConnections(),
    transactions: merged,
    monthlyData: defaultMonthlyData,
    kpis: defaultKpis,
    financialSummary: defaultSummary,
    hasLiveData: liveTxns.length > 0,
  };
}
