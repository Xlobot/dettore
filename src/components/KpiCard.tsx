// src/components/KpiCard.tsx — Reusable KPI card with sparkline and trend
'use client';

import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import clsx from 'clsx';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  Tooltip,
} from 'recharts';
import type { KPI } from '@/lib/mockData';

interface KpiCardProps {
  kpi: KPI;
  className?: string;
}

function SparklineTooltip({ active, payload }: { active?: boolean; payload?: { value: number }[] }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="px-2 py-1 rounded-lg bg-surface border border-surface-border text-xs text-text-primary shadow-lg">
      {typeof payload[0].value === 'number' && payload[0].value > 1000
        ? `$${(payload[0].value / 1000).toFixed(0)}K`
        : `${payload[0].value}`}
    </div>
  );
}

export default function KpiCard({ kpi, className }: KpiCardProps) {
  const isPositive = kpi.delta > 0;
  const isNeutral = kpi.delta === 0;

  const sparkData = kpi.trend.map((v, i) => ({ i, value: v }));

  return (
    <div
      data-testid="kpi-card"
      className={clsx(
        'glass-card p-5 flex flex-col gap-3 cursor-default',
        'hover:scale-[1.02] transition-all duration-300',
        className
      )}
    >
      {/* Header */}
      <div className="flex items-start justify-between">
        <p className="text-xs font-semibold text-text-muted uppercase tracking-wider">{kpi.label}</p>
        <span
          className={clsx('stat-badge', isPositive ? 'up' : isNeutral ? '' : 'down')}
          data-testid="kpi-delta"
        >
          {isPositive ? (
            <TrendingUp size={10} />
          ) : isNeutral ? (
            <Minus size={10} />
          ) : (
            <TrendingDown size={10} />
          )}
          {isPositive ? '+' : ''}{kpi.delta}%
        </span>
      </div>

      {/* Value */}
      <div className="flex items-end gap-2">
        <p
          className="font-display text-2xl font-bold text-text-primary"
          data-testid="kpi-value"
        >
          {kpi.value}
        </p>
      </div>

      {/* Sparkline */}
      <div className="h-12 -mx-1">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={sparkData} margin={{ top: 2, right: 2, left: 2, bottom: 2 }}>
            <defs>
              <linearGradient id={`grad-${kpi.label}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={kpi.color} stopOpacity={0.4} />
                <stop offset="100%" stopColor={kpi.color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <Tooltip content={<SparklineTooltip />} />
            <Area
              type="monotone"
              dataKey="value"
              stroke={kpi.color}
              strokeWidth={1.5}
              fill={`url(#grad-${kpi.label})`}
              dot={false}
              activeDot={{ r: 3, fill: kpi.color }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Footer */}
      <div className="flex items-center gap-2">
        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: kpi.color }} />
        <span className="text-[11px] text-text-muted">
          {isPositive ? 'Up' : isNeutral ? 'Flat' : 'Down'} vs last month
        </span>
      </div>
    </div>
  );
}
