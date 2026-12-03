// src/components/KpiCard.tsx — Reusable KPI card aligned with Ink & Amber design system
'use client';

import { useId } from 'react';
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

function formatTooltipValue(value: number, unit: string): string {
  if (unit === '%') return `${value}%`;
  if (unit === 'K') return `$${value}K`;
  if (unit === '$' && Math.abs(value) >= 1000) return `$${(value / 1000).toFixed(0)}K`;
  if (unit === '$') return `$${value.toLocaleString()}`;
  return `${value}${unit}`;
}

function SparklineTooltip({
  active,
  payload,
  unit,
}: {
  active?: boolean;
  payload?: { value: number }[];
  unit: string;
}) {
  if (!active || !payload?.length) return null;
  const val = payload[0].value;
  return (
    <div className="px-2 py-1 rounded-md bg-[#0b0d14] border border-[rgba(238,240,245,0.08)] font-mono text-xs text-[#eef0f5] tabular-nums">
      {typeof val === 'number' ? formatTooltipValue(val, unit) : `${val}`}
    </div>
  );
}

export default function KpiCard({ kpi, className }: KpiCardProps) {
  const rawId = useId();
  const gradientId = `grad-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const isPositive = kpi.delta > 0;
  const isNeutral = kpi.delta === 0;

  const sparkData = kpi.trend.map((v, i) => ({ i, value: v }));

  return (
    <div
      data-testid="kpi-card"
      className={clsx('glass-card p-5 flex flex-col gap-3', className)}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-[#7a8296]">{kpi.label}</p>
        <span
          className={clsx('stat-badge', isPositive ? 'up' : isNeutral ? 'text-[#7a8296] bg-[#1a1e28]' : 'down')}
          data-testid="kpi-delta"
        >
          {isPositive ? (
            <TrendingUp size={10} strokeWidth={1.5} aria-hidden="true" />
          ) : isNeutral ? (
            <Minus size={10} strokeWidth={1.5} aria-hidden="true" />
          ) : (
            <TrendingDown size={10} strokeWidth={1.5} aria-hidden="true" />
          )}
          {isPositive ? '+' : ''}{kpi.delta}%
        </span>
      </div>

      {/* Value */}
      <div className="flex items-end gap-2">
        <p
          className="font-mono text-2xl font-medium tabular-nums text-[#eef0f5]"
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
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={kpi.color} stopOpacity={0.28} />
                <stop offset="100%" stopColor={kpi.color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <Tooltip content={<SparklineTooltip unit={kpi.unit} />} />
            <Area
              type="monotone"
              dataKey="value"
              stroke={kpi.color}
              strokeWidth={1.5}
              fill={`url(#${gradientId})`}
              dot={false}
              activeDot={{ r: 3, fill: kpi.color }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Footer */}
      <div className="flex items-center gap-2">
        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: kpi.color }} />
        <span className="text-xs text-[#7a8296]">
          {isPositive ? 'Up' : isNeutral ? 'Flat' : 'Down'} vs last month
        </span>
      </div>
    </div>
  );
}
