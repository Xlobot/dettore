// src/app/(app)/pnl/page.tsx — Predictive P&L Workspace (unified Ink & Amber UI)
'use client';

import { useState, useMemo } from 'react';
import {
  ComposedChart, Area, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend, ReferenceLine,
} from 'recharts';
import { Sliders, TrendingUp, Target, AlertCircle, DollarSign, BarChart3, Award } from 'lucide-react';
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
    <div className="px-3.5 py-2.5 rounded-xl bg-[#0b0d14] border border-[rgba(238,240,245,0.08)] text-xs">
      <div className="flex items-center gap-2 mb-1.5">
        <p className="font-medium text-[#eef0f5]">{label}</p>
        {isProjected && (
          <span className="font-mono text-[10px] bg-[#f59e0b]/15 text-[#f59e0b] px-1.5 py-0.5 rounded">Forecast</span>
        )}
      </div>
      {payload.map((p) => (
        <p key={p.name} className="flex items-center gap-2 font-mono tabular-nums" style={{ color: p.color }}>
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color }} />
          {p.name}: <span className="font-medium">${(p.value / 1000).toFixed(1)}K</span>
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
      startMonthIndex: 11,
    }
  ), [growthRate, expenseGrowth, seasonalFactor, forecastMonths, baseRevenue, baseExpenses]);

  const combined = useMemo(() => combineHistoricalAndForecast(monthlyData, forecast), [forecast]);
  const summary = useMemo(() => calculateForecastSummary(forecast), [forecast]);
  const endArr = ((forecast[forecast.length - 1]?.revenue ?? baseRevenue) * 12) / 1_000_000;

  const currentMonthIdx = combined.findIndex((d) => d.isProjected);
  const dividerMonth = currentMonthIdx > 0 ? combined[currentMonthIdx]?.month : undefined;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <p className="font-mono text-xs text-[#f59e0b] mb-1">Forecasting</p>
        <h1 className="page-title mb-1">Predictive P&amp;L forecast</h1>
        <p className="text-[#a3a9b8] text-sm">
          Compound growth and seasonal projections · Adjust parameters to model scenarios
        </p>
      </div>

      {/* Controls + Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 glass-card p-6 space-y-6">
          <div className="flex items-center gap-2 mb-2">
            <Sliders size={16} strokeWidth={1.5} className="text-[#f59e0b]" aria-hidden="true" />
            <h2 className="section-title text-base">Forecast parameters</h2>
          </div>

          {[
            {
              label: 'Revenue growth rate',
              value: growthRate,
              set: setGrowthRate,
              min: -10, max: 50, step: 0.5,
              accent: '#f59e0b',
              format: (v: number) => `${v}%`,
            },
            {
              label: 'Expense growth rate',
              value: expenseGrowth,
              set: setExpenseGrowth,
              min: 0, max: 20, step: 0.5,
              accent: '#e5484d',
              format: (v: number) => `${v}%`,
            },
            {
              label: 'Seasonal factor',
              value: seasonalFactor,
              set: setSeasonalFactor,
              min: 0, max: 2, step: 0.1,
              accent: '#a3a9b8',
              format: (v: number) => v === 0 ? 'None' : v === 2 ? 'High' : v.toFixed(1),
            },
            {
              label: 'Forecast months',
              value: forecastMonths,
              set: setForecastMonths,
              min: 1, max: 24, step: 1,
              accent: '#4cc38a',
              format: (v: number) => `${v} mo`,
            },
          ].map((slider) => (
            <div key={slider.label}>
              <div className="flex justify-between mb-1.5">
                <label className="text-xs text-[#a3a9b8]">{slider.label}</label>
                <span className="font-mono text-xs font-medium tabular-nums" style={{ color: slider.accent }}>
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
                  background: `linear-gradient(to right, ${slider.accent} 0%, ${slider.accent} ${((slider.value - slider.min) / (slider.max - slider.min)) * 100}%, #1a1e28 ${((slider.value - slider.min) / (slider.max - slider.min)) * 100}%, #1a1e28 100%)`
                }}
                id={`slider-${slider.label.toLowerCase().replace(/\s+/g, '-')}`}
              />
            </div>
          ))}

          {/* Projection Note */}
          <div className="p-3.5 rounded-xl bg-[#0b0d14] border border-[rgba(238,240,245,0.08)]">
            <p className="text-xs text-[#a3a9b8] leading-relaxed">
              At <span className="font-mono text-[#f59e0b]">{growthRate}% growth</span>, annualized run rate reaches{' '}
              <span className="font-mono text-[#4cc38a]">${endArr.toFixed(2)}M</span> at the end of the projection period.
            </p>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4 content-start">
          <h2 className="sm:col-span-2 section-title flex items-center gap-2">
            <Target size={16} strokeWidth={1.5} className="text-[#f59e0b]" aria-hidden="true" />
            Forecast summary · Next {forecastMonths} months
          </h2>
          {[
            { label: 'Projected revenue', value: `$${(summary.totalRevenue / 1000).toFixed(0)}K`, sub: `${forecastMonths}-month total`, colorClass: 'text-[#f59e0b]', Icon: DollarSign },
            { label: 'Projected expenses', value: `$${(summary.totalExpenses / 1000).toFixed(0)}K`, sub: `${forecastMonths}-month total`, colorClass: 'text-[#e5484d]', Icon: BarChart3 },
            { label: 'Projected net profit', value: `$${(summary.totalProfit / 1000).toFixed(0)}K`, sub: `Avg margin: ${summary.avgMargin}%`, colorClass: 'text-[#4cc38a]', Icon: TrendingUp },
            { label: 'Peak month', value: summary.peakMonth, sub: `$${(summary.peakProfit / 1000).toFixed(0)}K profit`, colorClass: 'text-[#eef0f5]', Icon: Award },
          ].map((stat) => {
            const Icon = stat.Icon;
            return (
              <div key={stat.label} className="glass-card p-5">
                <div className="flex items-center gap-2 mb-3">
                  <Icon size={15} strokeWidth={1.5} className="text-[#7a8296]" aria-hidden="true" />
                  <p className="text-xs text-[#7a8296]">{stat.label}</p>
                </div>
                <p className={clsx('font-mono text-2xl font-medium tabular-nums', stat.colorClass)}>{stat.value}</p>
                <p className="font-mono text-xs text-[#7a8296] mt-1">{stat.sub}</p>
              </div>
            );
          })}

          {growthRate > 30 && (
            <div className="sm:col-span-2 flex items-start gap-3 p-3.5 rounded-xl bg-[#f59e0b]/10 border border-[#f59e0b]/30">
              <AlertCircle size={16} strokeWidth={1.5} className="text-[#f59e0b] flex-shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-xs text-[#a3a9b8]">
                <span className="font-medium text-[#eef0f5]">High growth scenario detected.</span>{' '}
                Monthly growth rates above 30% carry higher variance; compare against conservative and base scenarios.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Forecast Chart */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-2 mb-5">
          <TrendingUp size={16} strokeWidth={1.5} className="text-[#f59e0b]" aria-hidden="true" />
          <h2 className="section-title">Historical + forecast overlay</h2>
          <span className="font-mono text-xs text-[#7a8296] ml-auto flex items-center gap-1.5">
            <span className="w-6 border-t border-dashed border-[#f59e0b] inline-block" />
            Forecast boundary
          </span>
        </div>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={combined} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
              <defs>
                <linearGradient id="gradForecastRev" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.22} />
                  <stop offset="100%" stopColor="#f59e0b" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradForecastProfit" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4cc38a" stopOpacity={0.18} />
                  <stop offset="100%" stopColor="#4cc38a" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(238,240,245,0.06)" />
              <XAxis dataKey="month" tick={{ fill: '#7a8296', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#7a8296', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v / 1000}K`} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ paddingTop: '16px', fontSize: '12px', color: '#a3a9b8' }} />
              {dividerMonth && (
                <ReferenceLine x={dividerMonth} stroke="#f59e0b" strokeDasharray="5 5" strokeWidth={1.25} label={{ value: 'Forecast', fill: '#f59e0b', fontSize: 11, position: 'top' }} />
              )}
              <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#f59e0b" strokeWidth={1.75} fill="url(#gradForecastRev)" dot={false} activeDot={{ r: 4 }} />
              <Area type="monotone" dataKey="profit" name="Net Profit" stroke="#4cc38a" strokeWidth={1.75} fill="url(#gradForecastProfit)" dot={false} activeDot={{ r: 4 }} />
              <Line type="monotone" dataKey="expenses" name="Expenses" stroke="#e5484d" strokeWidth={1.5} dot={false} strokeDasharray="4 2" />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
