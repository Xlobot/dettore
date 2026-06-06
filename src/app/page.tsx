// src/app/page.tsx — Main Dashboard
'use client';

import { useState } from 'react';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend, PieChart, Pie, Cell,
} from 'recharts';
import {
  RefreshCcw, Download, ArrowUpRight, Activity,
  DollarSign, Wallet, BarChart2, Calendar,
} from 'lucide-react';
import KpiCard from '@/components/KpiCard';
import { kpiData, monthlyData, transactions, financialSummary } from '@/lib/mockData';
import clsx from 'clsx';

const CATEGORY_COLORS: Record<string, string> = {
  revenue: '#10b981',
  expense: '#f43f5e',
  refund: '#fb923c',
};

const PIE_DATA = [
  { name: 'Payroll', value: 42000, color: '#a78bfa' },
  { name: 'Marketing', value: 18500, color: '#22d3ee' },
  { name: 'Infrastructure', value: 12200, color: '#38bdf8' },
  { name: 'Legal', value: 8400, color: '#fb923c' },
  { name: 'SaaS', value: 7100, color: '#10b981' },
  { name: 'Other', value: 9800, color: '#4a5a7a' },
];

function CustomTooltip({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="px-4 py-3 rounded-xl bg-surface-card border border-surface-border shadow-card text-sm">
      <p className="font-semibold text-text-primary mb-2">{label}</p>
      {payload.map((p) => (
        <p key={p.name} style={{ color: p.color }} className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color }} />
          {p.name}: <span className="font-semibold">${(p.value / 1000).toFixed(0)}K</span>
        </p>
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const [refreshing, setRefreshing] = useState(false);
  const [activeRange, setActiveRange] = useState<'3M' | '6M' | '12M'>('12M');

  const rangeMap = { '3M': 3, '6M': 6, '12M': 12 };
  const filteredData = monthlyData.slice(-rangeMap[activeRange]);

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1200);
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="page-title mb-1">Financial Dashboard</h1>
          <p className="text-text-secondary text-sm">
            Real-time overview · Last updated: <span className="text-brand-cyan">just now</span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleRefresh}
            className="btn-ghost"
            id="refresh-dashboard"
          >
            <RefreshCcw size={15} className={clsx(refreshing && 'animate-spin')} />
            Refresh
          </button>
          <button className="btn-primary" id="export-dashboard">
            <Download size={15} />
            Export
          </button>
        </div>
      </div>

      {/* Financial Summary Ribbon */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Annual Recurring Revenue', value: `$${(financialSummary.arr / 1000000).toFixed(2)}M`, icon: DollarSign, color: 'text-brand-cyan' },
          { label: 'Net Worth', value: `$${(financialSummary.netWorth / 1000).toFixed(0)}K`, icon: Wallet, color: 'text-brand-emerald' },
          { label: 'Cash Runway', value: `${financialSummary.runway} months`, icon: Calendar, color: 'text-brand-violet' },
          { label: 'Active Customers', value: financialSummary.customerCount.toLocaleString(), icon: Activity, color: 'text-brand-orange' },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="glass-card px-5 py-4 flex items-center gap-4">
              <div className={clsx('p-2.5 rounded-xl bg-surface-hover', stat.color)}>
                <Icon size={18} />
              </div>
              <div>
                <p className="text-xs text-text-muted font-medium">{stat.label}</p>
                <p className={clsx('font-display font-bold text-xl', stat.color)}>{stat.value}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* KPI Cards */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="section-title">Key Performance Indicators</h2>
          <span className="text-xs text-text-muted flex items-center gap-1.5">
            <BarChart2 size={13} className="text-brand-cyan" />
            12-month trailing
          </span>
        </div>
        <div className="grid grid-cols-3 gap-4" id="kpi-grid">
          {kpiData.map((kpi) => (
            <KpiCard key={kpi.label} kpi={kpi} />
          ))}
        </div>
      </div>

      {/* Revenue vs Expenses Chart */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="section-title">Revenue vs Expenses</h2>
            <p className="text-xs text-text-muted mt-0.5">Monthly comparison with profit trend</p>
          </div>
          <div className="flex gap-1 bg-surface p-1 rounded-xl border border-surface-border">
            {(['3M', '6M', '12M'] as const).map((range) => (
              <button
                key={range}
                id={`range-${range}`}
                onClick={() => setActiveRange(range)}
                className={clsx(
                  'px-3 py-1 rounded-lg text-xs font-semibold transition-all duration-200',
                  activeRange === range
                    ? 'bg-brand-cyan text-surface shadow-glow-cyan'
                    : 'text-text-muted hover:text-text-secondary'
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
                  <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradProfit" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1a2540" />
              <XAxis dataKey="month" tick={{ fill: '#8899bb', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#8899bb', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v / 1000}K`} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ paddingTop: '16px', fontSize: '12px', color: '#8899bb' }} />
              <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#22d3ee" strokeWidth={2} fill="url(#gradRevenue)" dot={false} activeDot={{ r: 4, fill: '#22d3ee' }} />
              <Area type="monotone" dataKey="profit" name="Net Profit" stroke="#10b981" strokeWidth={2} fill="url(#gradProfit)" dot={false} activeDot={{ r: 4, fill: '#10b981' }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom Row: Bar Chart + Expense Pie + Transactions */}
      <div className="grid grid-cols-5 gap-6">
        {/* Monthly Bar Chart */}
        <div className="col-span-3 glass-card p-6">
          <h2 className="section-title mb-1">Monthly Cash Flow</h2>
          <p className="text-xs text-text-muted mb-5">Revenue, expenses, and net cash flow</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={filteredData} margin={{ top: 0, right: 0, left: 0, bottom: 0 }} barGap={2}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1a2540" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#8899bb', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#8899bb', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v / 1000}K`} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="revenue" name="Revenue" fill="#22d3ee" radius={[4, 4, 0, 0]} opacity={0.85} />
                <Bar dataKey="expenses" name="Expenses" fill="#f43f5e" radius={[4, 4, 0, 0]} opacity={0.75} />
                <Bar dataKey="cashFlow" name="Cash Flow" fill="#10b981" radius={[4, 4, 0, 0]} opacity={0.85} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Expense Breakdown Pie */}
        <div className="col-span-2 glass-card p-6 flex flex-col">
          <h2 className="section-title mb-1">Expense Breakdown</h2>
          <p className="text-xs text-text-muted mb-4">Current month allocation</p>
          <div className="flex-1 flex items-center justify-center">
            <PieChart width={180} height={180}>
              <Pie data={PIE_DATA} cx={85} cy={85} innerRadius={50} outerRadius={82} paddingAngle={3} dataKey="value">
                {PIE_DATA.map((entry, i) => (
                  <Cell key={i} fill={entry.color} opacity={0.85} />
                ))}
              </Pie>
              <Tooltip formatter={(v: number) => `$${(v / 1000).toFixed(1)}K`} contentStyle={{ background: '#0d1526', border: '1px solid #1a2540', borderRadius: '12px', fontSize: '12px' }} />
            </PieChart>
          </div>
          <div className="space-y-1.5 mt-2">
            {PIE_DATA.slice(0, 4).map((d) => (
              <div key={d.name} className="flex items-center gap-2 text-xs">
                <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: d.color }} />
                <span className="text-text-secondary flex-1">{d.name}</span>
                <span className="text-text-primary font-medium">${(d.value / 1000).toFixed(1)}K</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="section-title">Recent Transactions</h2>
            <p className="text-xs text-text-muted mt-0.5">Across all connected platforms</p>
          </div>
          <button className="btn-ghost text-xs" id="view-all-transactions">
            View All <ArrowUpRight size={13} />
          </button>
        </div>
        <div className="space-y-2">
          {transactions.slice(0, 8).map((txn) => (
            <div
              key={txn.id}
              className="flex items-center gap-4 px-4 py-3 rounded-xl hover:bg-surface-hover transition-colors duration-150 group"
            >
              <div className={clsx(
                'w-2 h-2 rounded-full flex-shrink-0',
                txn.category === 'revenue' ? 'bg-brand-emerald' :
                txn.category === 'refund' ? 'bg-brand-orange' : 'bg-brand-rose'
              )} />
              <div className="flex-1 min-w-0">
                <p className="text-sm text-text-primary font-medium truncate">{txn.description}</p>
                <p className="text-xs text-text-muted">{txn.date} · {txn.source}</p>
              </div>
              <span className={clsx(
                'text-sm font-semibold flex-shrink-0',
                txn.amount > 0 ? 'text-brand-emerald' : 'text-brand-rose'
              )}>
                {txn.amount > 0 ? '+' : ''}${Math.abs(txn.amount).toLocaleString()}
              </span>
              <span className={clsx(
                'text-[10px] font-semibold px-2 py-0.5 rounded-full flex-shrink-0',
                txn.status === 'completed' ? 'bg-brand-emerald/10 text-brand-emerald' :
                txn.status === 'pending' ? 'bg-brand-orange/10 text-brand-orange' :
                'bg-brand-rose/10 text-brand-rose'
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
