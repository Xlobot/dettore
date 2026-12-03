// src/app/(app)/dashboard/page.tsx — Main Dashboard (unified Ink & Amber UI)
'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend, PieChart, Pie, Cell,
} from 'recharts';
import {
  RefreshCcw, Download, ArrowUpRight, Activity,
  DollarSign, Wallet, BarChart2, Calendar,
} from 'lucide-react';
import KpiCard from '@/components/KpiCard';
import { kpiData, monthlyData, transactions as defaultTransactions, financialSummary } from '@/lib/mockData';
import type { Transaction } from '@/lib/mockData';
import clsx from 'clsx';

const PIE_DATA = [
  { name: 'Payroll', value: 42000, color: '#f59e0b' },
  { name: 'Marketing', value: 18500, color: '#4cc38a' },
  { name: 'Infrastructure', value: 12200, color: '#a3a9b8' },
  { name: 'Legal', value: 8400, color: '#fbbf24' },
  { name: 'SaaS', value: 7100, color: '#7a8296' },
  { name: 'Other', value: 9800, color: '#3b4254' },
];

function CustomTooltip({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="px-3.5 py-2.5 rounded-xl bg-[#0b0d14] border border-[rgba(238,240,245,0.08)] text-xs">
      <p className="font-medium text-[#eef0f5] mb-1.5">{label}</p>
      {payload.map((p) => (
        <p key={p.name} style={{ color: p.color }} className="flex items-center gap-2 font-mono tabular-nums">
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color }} />
          {p.name}: <span className="font-medium">${(p.value / 1000).toFixed(0)}K</span>
        </p>
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState('just now');
  const [showAllTransactions, setShowAllTransactions] = useState(false);
  const [activeRange, setActiveRange] = useState<'3M' | '6M' | '12M'>('12M');
  const [liveTransactions, setLiveTransactions] = useState<Transaction[]>(defaultTransactions);
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const rangeMap = { '3M': 3, '6M': 6, '12M': 12 };
  const filteredData = monthlyData.slice(-rangeMap[activeRange]);
  const visibleTransactions = showAllTransactions ? liveTransactions : liveTransactions.slice(0, 8);

  const loadLedger = useCallback(async () => {
    try {
      const res = await fetch('/api/ledger', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as { transactions?: Transaction[] };
      if (data.transactions?.length) {
        setLiveTransactions(data.transactions);
      }
    } catch {
      // Keep mock fallback if offline
    }
  }, []);

  useEffect(() => {
    loadLedger();
    return () => {
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
    };
  }, [loadLedger]);

  const handleRefresh = async () => {
    if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
    setRefreshing(true);
    await loadLedger();
    refreshTimerRef.current = setTimeout(() => {
      setRefreshing(false);
      setLastUpdated(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    }, 600);
  };

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      range: activeRange,
      financialSummary,
      kpis: kpiData,
      monthlyData: filteredData,
      transactions: liveTransactions,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `dettore-dashboard-${activeRange.toLowerCase()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-[#f59e0b] mb-1">Overview</p>
          <h1 className="page-title mb-1">Financial dashboard</h1>
          <p className="text-[#a3a9b8] text-sm">
            Real-time ledger · Last updated: <span className="font-mono text-[#eef0f5]">{lastUpdated}</span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleRefresh}
            className="btn-ghost"
            id="refresh-dashboard"
          >
            <RefreshCcw size={15} strokeWidth={1.5} className={clsx(refreshing && 'animate-spin')} />
            Refresh
          </button>
          <button type="button" onClick={handleExport} className="btn-primary" id="export-dashboard">
            <Download size={15} strokeWidth={1.5} />
            Export
          </button>
        </div>
      </div>

      {/* Financial Summary Ribbon */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Annual recurring revenue', value: `$${(financialSummary.arr / 1000000).toFixed(2)}M`, icon: DollarSign, color: 'text-[#f59e0b]' },
          { label: 'Net worth', value: `$${(financialSummary.netWorth / 1000).toFixed(0)}K`, icon: Wallet, color: 'text-[#4cc38a]' },
          { label: 'Cash runway', value: `${financialSummary.runway} months`, icon: Calendar, color: 'text-[#eef0f5]' },
          { label: 'Active customers', value: financialSummary.customerCount.toLocaleString(), icon: Activity, color: 'text-[#eef0f5]' },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="glass-card px-5 py-4 flex items-center gap-4">
              <div className="p-2.5 rounded-lg bg-[#1a1e28] border border-[rgba(238,240,245,0.08)] text-[#a3a9b8]">
                <Icon size={16} strokeWidth={1.5} aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs text-[#7a8296]">{stat.label}</p>
                <p className={clsx('font-mono font-medium text-xl tabular-nums mt-0.5', stat.color)}>{stat.value}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* KPI Cards */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="section-title">Key performance indicators</h2>
          <span className="font-mono text-xs text-[#7a8296] flex items-center gap-1.5">
            <BarChart2 size={13} strokeWidth={1.5} className="text-[#f59e0b]" aria-hidden="true" />
            12-month trailing
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" id="kpi-grid">
          {kpiData.map((kpi) => (
            <KpiCard key={kpi.label} kpi={kpi} />
          ))}
        </div>
      </div>

      {/* Revenue vs Expenses Chart */}
      <div className="glass-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="section-title">Revenue vs net profit</h2>
            <p className="text-xs text-[#7a8296] mt-0.5">Monthly comparison across connected ledgers</p>
          </div>
          <div className="flex gap-1 bg-[#0b0d14] p-1 rounded-lg border border-[rgba(238,240,245,0.08)]">
            {(['3M', '6M', '12M'] as const).map((range) => (
              <button
                key={range}
                type="button"
                id={`range-${range}`}
                onClick={() => setActiveRange(range)}
                className={clsx(
                  'px-3 h-8 rounded-md font-mono text-xs font-medium transition-colors duration-150 cursor-pointer',
                  activeRange === range
                    ? 'bg-[#1a1e28] text-[#eef0f5]'
                    : 'text-[#7a8296] hover:text-[#eef0f5]'
                )}
              >
                {range}
              </button>
            ))}
          </div>
        </div>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={filteredData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
              <defs>
                <linearGradient id="gradRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="#f59e0b" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradProfit" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4cc38a" stopOpacity={0.22} />
                  <stop offset="100%" stopColor="#4cc38a" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(238,240,245,0.06)" />
              <XAxis dataKey="month" tick={{ fill: '#7a8296', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#7a8296', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v / 1000}K`} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ paddingTop: '16px', fontSize: '12px', color: '#a3a9b8' }} />
              <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#f59e0b" strokeWidth={1.75} fill="url(#gradRevenue)" dot={false} activeDot={{ r: 4, fill: '#f59e0b' }} />
              <Area type="monotone" dataKey="profit" name="Net Profit" stroke="#4cc38a" strokeWidth={1.75} fill="url(#gradProfit)" dot={false} activeDot={{ r: 4, fill: '#4cc38a' }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom Row: Bar Chart + Expense Pie */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 glass-card p-6">
          <h2 className="section-title mb-1">Monthly cash flow</h2>
          <p className="text-xs text-[#7a8296] mb-5">Revenue, expenses, and net cash flow</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={filteredData} margin={{ top: 0, right: 0, left: 0, bottom: 0 }} barGap={2}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(238,240,245,0.06)" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#7a8296', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#7a8296', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v / 1000}K`} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="revenue" name="Revenue" fill="#f59e0b" radius={[3, 3, 0, 0]} opacity={0.9} />
                <Bar dataKey="expenses" name="Expenses" fill="#e5484d" radius={[3, 3, 0, 0]} opacity={0.75} />
                <Bar dataKey="cashFlow" name="Cash Flow" fill="#4cc38a" radius={[3, 3, 0, 0]} opacity={0.85} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-2 glass-card p-6 flex flex-col">
          <h2 className="section-title mb-1">Expense breakdown</h2>
          <p className="text-xs text-[#7a8296] mb-4">Current month allocation</p>
          <div className="flex-1 flex items-center justify-center">
            <PieChart width={180} height={180}>
              <Pie data={PIE_DATA} cx={90} cy={90} innerRadius={50} outerRadius={82} paddingAngle={3} dataKey="value">
                {PIE_DATA.map((entry, i) => (
                  <Cell key={i} fill={entry.color} opacity={0.9} />
                ))}
              </Pie>
              <Tooltip formatter={(v: number) => `$${(v / 1000).toFixed(1)}K`} contentStyle={{ background: '#0b0d14', border: '1px solid rgba(238,240,245,0.08)', borderRadius: '10px', fontSize: '12px' }} />
            </PieChart>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 mt-2">
            {PIE_DATA.map((d) => (
              <div key={d.name} className="flex items-center gap-2 text-xs">
                <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: d.color }} />
                <span className="text-[#a3a9b8] flex-1 truncate">{d.name}</span>
                <span className="font-mono text-[#eef0f5] tabular-nums">${(d.value / 1000).toFixed(1)}K</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="section-title">Recent transactions</h2>
            <p className="text-xs text-[#7a8296] mt-0.5">Across all connected platforms</p>
          </div>
          <button
            type="button"
            onClick={() => setShowAllTransactions((prev) => !prev)}
            className="btn-ghost text-xs h-9"
            id="view-all-transactions"
          >
            {showAllTransactions ? 'Show less' : 'View all'} <ArrowUpRight size={13} strokeWidth={1.5} />
          </button>
        </div>
        <div className="divide-y divide-[rgba(238,240,245,0.08)]">
          {visibleTransactions.map((txn) => (
            <div
              key={txn.id}
              className="flex items-center gap-4 px-2 py-3 hover:bg-[#1a1e28]/50 transition-colors duration-150"
            >
              <div className={clsx(
                'w-2 h-2 rounded-full flex-shrink-0',
                txn.category === 'revenue' ? 'bg-[#4cc38a]' :
                txn.category === 'refund' ? 'bg-[#f59e0b]' : 'bg-[#e5484d]'
              )} />
              <div className="flex-1 min-w-0">
                <p className="text-sm text-[#eef0f5] truncate">{txn.description}</p>
                <p className="font-mono text-xs text-[#7a8296]">{txn.date} · {txn.source}</p>
              </div>
              <span className={clsx(
                'font-mono text-sm font-medium tabular-nums flex-shrink-0',
                txn.amount > 0 ? 'text-[#4cc38a]' : 'text-[#e5484d]'
              )}>
                {txn.amount > 0 ? '+' : '-'}${Math.abs(txn.amount).toLocaleString()}
              </span>
              <span className={clsx(
                'font-mono text-[11px] px-2 py-0.5 rounded-md flex-shrink-0',
                txn.status === 'completed' ? 'bg-[#4cc38a]/10 text-[#4cc38a]' :
                txn.status === 'pending' ? 'bg-[#f59e0b]/10 text-[#f59e0b]' :
                'bg-[#e5484d]/10 text-[#e5484d]'
              )}>
                {txn.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
