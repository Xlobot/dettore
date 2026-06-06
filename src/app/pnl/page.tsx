// src/app/pnl/page.tsx — Predictive P&L Workspace
'use client';

import { useState, useMemo } from 'react';
import {
  ComposedChart, Area, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend, ReferenceLine,
} from 'recharts';
import { Sliders, TrendingUp, Target, Zap, AlertCircle } from 'lucide-react';
import { monthlyData } from '@/lib/mockData';
import {
  generateForecast,
  combineHistoricalAndForecast,
  calculateForecastSummary,
} from '@/lib/prediction';
import clsx from 'clsx';

function CustomTooltip({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string; payload: { isProjected?: boolean } }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  const isProjected = payload[0]?.payload?.isProjected;
  return (
    <div className="px-4 py-3 rounded-xl bg-surface-card border border-surface-border shadow-card text-sm">
      <div className="flex items-center gap-2 mb-2">
        <p className="font-semibold text-text-primary">{label}</p>
        {isProjected && (
          <span className="text-[10px] bg-brand-violet/20 text-brand-violet px-1.5 py-0.5 rounded-full font-bold">FORECAST</span>
        )}
      </div>
      {payload.map((p) => (
        <p key={p.name} className="flex items-center gap-2 text-xs" style={{ color: p.color }}>
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color }} />
          {p.name}: <span className="font-semibold">${(p.value / 1000).toFixed(1)}K</span>
        </p>
      ))}
    </div>
  );
}

export default function PnLPage() {
  const [growthRate, setGrowthRate] = useState(11.4);
  const [expenseGrowth, setExpenseGrowth] = useState(4.0);
  const [seasonalFactor, setSeasonalFactor] = useState(1.0);
  const [forecastMonths, setForecastMonths] = useState(6);

  const baseRevenue = monthlyData[monthlyData.length - 1].revenue;
  const baseExpenses = monthlyData[monthlyData.length - 1].expenses;

  const forecast = useMemo(() => generateForecast(
    monthlyData.map((d) => d.revenue),
    monthlyData.map((d) => d.expenses),
    {
      growthRate: growthRate / 100,
      expenseGrowthRate: expenseGrowth / 100,
      seasonalFactor,
      months: forecastMonths,
      baseRevenue,
      baseExpenses,
    }
  ), [growthRate, expenseGrowth, seasonalFactor, forecastMonths, baseRevenue, baseExpenses]);

  const combined = useMemo(() => combineHistoricalAndForecast(monthlyData, forecast), [forecast]);
  const summary = useMemo(() => calculateForecastSummary(forecast), [forecast]);

  const currentMonthIdx = combined.findIndex((d) => d.isProjected);
  const dividerMonth = currentMonthIdx > 0 ? combined[currentMonthIdx]?.month : undefined;

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="page-title mb-1">Predictive P&L Forecast</h1>
        <p className="text-text-secondary text-sm">
          AI-powered profit & loss projections · Adjust parameters to model different scenarios
        </p>
      </div>

      {/* Controls + Summary */}
      <div className="grid grid-cols-3 gap-6">
        {/* Sliders Panel */}
        <div className="col-span-1 glass-card p-6 space-y-6">
          <div className="flex items-center gap-2 mb-2">
            <Sliders size={16} className="text-brand-cyan" />
            <h2 className="section-title text-base">Forecast Parameters</h2>
          </div>

          {[
            {
              label: 'Revenue Growth Rate',
              value: growthRate,
              set: setGrowthRate,
              min: -10, max: 50, step: 0.5,
              color: '#22d3ee',
              format: (v: number) => `${v}%`,
            },
            {
              label: 'Expense Growth Rate',
              value: expenseGrowth,
              set: setExpenseGrowth,
              min: 0, max: 20, step: 0.5,
              color: '#f43f5e',
              format: (v: number) => `${v}%`,
            },
            {
              label: 'Seasonal Factor',
              value: seasonalFactor,
              set: setSeasonalFactor,
              min: 0, max: 2, step: 0.1,
              color: '#a78bfa',
              format: (v: number) => v === 0 ? 'None' : v === 2 ? 'High' : v.toFixed(1),
            },
            {
              label: 'Forecast Months',
              value: forecastMonths,
              set: setForecastMonths,
              min: 1, max: 24, step: 1,
              color: '#fb923c',
              format: (v: number) => `${v} mo`,
            },
          ].map((slider) => (
            <div key={slider.label}>
              <div className="flex justify-between mb-1.5">
                <label className="text-xs font-medium text-text-secondary">{slider.label}</label>
                <span className="text-xs font-bold" style={{ color: slider.color }}>
                  {slider.format(slider.value)}
                </span>
              </div>
              <input
                type="range"
                min={slider.min}
                max={slider.max}
                step={slider.step}
                value={slider.value}
                onChange={(e) => slider.set(Number(e.target.value))}
                className="w-full h-1.5 rounded-full appearance-none cursor-pointer"
                style={{
                  background: `linear-gradient(to right, ${slider.color} 0%, ${slider.color} ${((slider.value - slider.min) / (slider.max - slider.min)) * 100}%, #1a2540 ${((slider.value - slider.min) / (slider.max - slider.min)) * 100}%, #1a2540 100%)`
                }}
                id={`slider-${slider.label.toLowerCase().replace(/\s+/g, '-')}`}
              />
            </div>
          ))}

          {/* AI Insight */}
          <div className="p-3 rounded-xl bg-brand-cyan/5 border border-brand-cyan/20">
            <div className="flex items-start gap-2">
              <Zap size={14} className="text-brand-cyan mt-0.5 flex-shrink-0" />
              <p className="text-xs text-text-secondary leading-relaxed">
                At <span className="text-brand-cyan font-semibold">{growthRate}% growth</span>,
                your ARR will reach <span className="text-brand-emerald font-semibold">
                  ${((summary.totalRevenue / forecastMonths * 12) / 1000000).toFixed(2)}M
                </span> by end of projection period.
              </p>
            </div>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="col-span-2 grid grid-cols-2 gap-4 content-start">
          <h2 className="col-span-2 section-title flex items-center gap-2">
            <Target size={16} className="text-brand-cyan" />
            Forecast Summary — Next {forecastMonths} Months
          </h2>
          {[
            { label: 'Projected Revenue', value: `$${(summary.totalRevenue / 1000).toFixed(0)}K`, sub: `${forecastMonths}-month total`, color: 'brand-cyan', icon: '💰' },
            { label: 'Projected Expenses', value: `$${(summary.totalExpenses / 1000).toFixed(0)}K`, sub: `${forecastMonths}-month total`, color: 'brand-rose', icon: '📊' },
            { label: 'Projected Net Profit', value: `$${(summary.totalProfit / 1000).toFixed(0)}K`, sub: `Avg margin: ${summary.avgMargin}%`, color: 'brand-emerald', icon: '📈' },
            { label: 'Peak Month', value: summary.peakMonth, sub: `$${(summary.peakProfit / 1000).toFixed(0)}K profit`, color: 'brand-violet', icon: '🏆' },
          ].map((stat) => (
            <div key={stat.label} className="glass-card p-5">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-xl">{stat.icon}</span>
                <p className="text-xs font-medium text-text-muted">{stat.label}</p>
              </div>
              <p className={clsx('font-display text-2xl font-bold', `text-${stat.color}`)}>{stat.value}</p>
              <p className="text-xs text-text-muted mt-1">{stat.sub}</p>
            </div>
          ))}

          {/* Confidence Note */}
          {growthRate > 30 && (
            <div className="col-span-2 flex items-start gap-3 p-3 rounded-xl bg-brand-orange/5 border border-brand-orange/20">
              <AlertCircle size={16} className="text-brand-orange flex-shrink-0 mt-0.5" />
              <p className="text-xs text-text-secondary">
                <span className="font-semibold text-brand-orange">High growth scenario detected.</span>{' '}
                Growth rates above 30% are aggressive — confidence interval reduces to ~60%. Consider conservative and base-case scenarios.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Forecast Chart */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-2 mb-5">
          <TrendingUp size={16} className="text-brand-cyan" />
          <h2 className="section-title">Historical + Forecast Overlay</h2>
          <span className="text-xs text-text-muted ml-auto flex items-center gap-1.5">
            <span className="w-8 border-t-2 border-dashed border-brand-violet inline-block" />
            Forecast period
          </span>
        </div>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={combined} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
              <defs>
                <linearGradient id="gradForecastRev" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.2} />
                  <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradForecastProfit" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity={0.2} />
                  <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1a2540" />
              <XAxis dataKey="month" tick={{ fill: '#8899bb', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#8899bb', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v / 1000}K`} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ paddingTop: '16px', fontSize: '12px', color: '#8899bb' }} />
              {dividerMonth && (
                <ReferenceLine x={dividerMonth} stroke="#a78bfa" strokeDasharray="5 5" strokeWidth={1.5} label={{ value: 'Forecast →', fill: '#a78bfa', fontSize: 11, position: 'top' }} />
              )}
              <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#22d3ee" strokeWidth={2} fill="url(#gradForecastRev)" dot={false} activeDot={{ r: 4 }} />
              <Area type="monotone" dataKey="profit" name="Net Profit" stroke="#10b981" strokeWidth={2} fill="url(#gradForecastProfit)" dot={false} activeDot={{ r: 4 }} />
              <Line type="monotone" dataKey="expenses" name="Expenses" stroke="#f43f5e" strokeWidth={1.5} dot={false} strokeDasharray="4 2" />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
