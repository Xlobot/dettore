// src/components/landing/HeroWorkbench.tsx — Interactive live P&L and ledger preview
'use client';

import { useMemo, useState } from 'react';
import { monthlyData, transactions } from '@/lib/mockData';
import { generateForecast, calculateForecastSummary } from '@/lib/prediction';

type ScenarioKey = 'conservative' | 'base' | 'expansion';
type SourceFilter = 'All' | 'Shopify' | 'Xero' | 'QuickBooks';

const SCENARIOS: Record<ScenarioKey, { label: string; growth: number; expense: number }> = {
  conservative: { label: 'Conservative', growth: 4.0, expense: 3.5 },
  base: { label: 'Base case', growth: 11.4, expense: 4.0 },
  expansion: { label: 'Expansion', growth: 18.0, expense: 6.5 },
};

const SOURCE_FILTERS: SourceFilter[] = ['All', 'Shopify', 'Xero', 'QuickBooks'];

function formatDollars(amount: number): string {
  const abs = Math.abs(Math.round(amount));
  const formatted = `$${abs.toLocaleString('en-US')}`;
  return amount < 0 ? `-${formatted}` : formatted;
}

export default function HeroWorkbench() {
  const [scenario, setScenario] = useState<ScenarioKey>('base');
  const [growthRate, setGrowthRate] = useState<number>(SCENARIOS.base.growth);
  const [expenseRate, setExpenseRate] = useState<number>(SCENARIOS.base.expense);
  const [selectedMonthIdx, setSelectedMonthIdx] = useState<number>(5);
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('All');

  const baseRevenue = monthlyData[monthlyData.length - 1].revenue;
  const baseExpenses = monthlyData[monthlyData.length - 1].expenses;

  const forecast = useMemo(
    () =>
      generateForecast(
        monthlyData.map((d) => d.revenue),
        monthlyData.map((d) => d.expenses),
        {
          growthRate: growthRate / 100,
          expenseGrowthRate: expenseRate / 100,
          seasonalFactor: 1.0,
          months: 6,
          baseRevenue,
          baseExpenses,
          startMonthIndex: 11,
        }
      ),
    [growthRate, expenseRate, baseRevenue, baseExpenses]
  );

  const summary = useMemo(() => calculateForecastSummary(forecast), [forecast]);
  const maxRevenue = useMemo(
    () => Math.max(...forecast.map((pt) => pt.revenue), 1),
    [forecast]
  );
  const activePoint = forecast[selectedMonthIdx] ?? forecast[forecast.length - 1];

  const filteredTxns = useMemo(() => {
    const list =
      sourceFilter === 'All'
        ? transactions
        : transactions.filter((txn) => txn.source === sourceFilter);
    return list.slice(0, 3);
  }, [sourceFilter]);

  const applyScenario = (key: ScenarioKey) => {
    setScenario(key);
    setGrowthRate(SCENARIOS[key].growth);
    setExpenseRate(SCENARIOS[key].expense);
  };

  return (
    <div
      id="workbench"
      className="rounded-2xl border border-[rgba(238,240,245,0.08)] bg-[#11141c] overflow-hidden"
    >
      {/* Window header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(238,240,245,0.08)] px-5 py-3.5 bg-[#0e1118]">
        <div className="flex items-center gap-2.5">
          <span className="h-2 w-2 rounded-full bg-[#4cc38a]" aria-hidden="true" />
          <span className="font-mono text-xs text-[#a3a9b8]">6-month P&amp;L model</span>
        </div>

        {/* Scenario presets */}
        <div role="tablist" aria-label="Forecast scenarios" className="flex items-center gap-1 rounded-lg bg-[#0b0d14] p-1 border border-[rgba(238,240,245,0.08)]">
          {(Object.keys(SCENARIOS) as ScenarioKey[]).map((key) => {
            const active = scenario === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => applyScenario(key)}
                className={`h-8 rounded-md px-2.5 text-xs font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b] ${
                  active
                    ? 'bg-[#1a1e28] text-[#eef0f5] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
                    : 'text-[#7a8296] hover:text-[#eef0f5]'
                }`}
              >
                {SCENARIOS[key].label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive sliders + KPI totals */}
      <div className="p-5 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-xl border border-[rgba(238,240,245,0.08)] bg-[#0b0d14] px-4 py-3">
            <div className="flex items-center justify-between mb-2">
              <label htmlFor="hero-growth-slider" className="text-xs text-[#a3a9b8]">
                Monthly revenue growth
              </label>
              <span className="font-mono text-xs font-medium tabular-nums text-[#f59e0b]" data-testid="hero-growth-value">
                {growthRate.toFixed(1)}%
              </span>
            </div>
            <input
              id="hero-growth-slider"
              type="range"
              min={-5}
              max={30}
              step={0.5}
              value={growthRate}
              onChange={(e) => setGrowthRate(Number(e.target.value))}
              className="w-full h-1.5 rounded-full accent-[#f59e0b] cursor-pointer"
            />
          </div>

          <div className="rounded-xl border border-[rgba(238,240,245,0.08)] bg-[#0b0d14] px-4 py-3">
            <div className="flex items-center justify-between mb-2">
              <label htmlFor="hero-expense-slider" className="text-xs text-[#a3a9b8]">
                Monthly expense growth
              </label>
              <span className="font-mono text-xs font-medium tabular-nums text-[#eef0f5]" data-testid="hero-expense-value">
                {expenseRate.toFixed(1)}%
              </span>
            </div>
            <input
              id="hero-expense-slider"
              type="range"
              min={0}
              max={15}
              step={0.5}
              value={expenseRate}
              onChange={(e) => setExpenseRate(Number(e.target.value))}
              className="w-full h-1.5 rounded-full accent-[#eef0f5] cursor-pointer"
            />
          </div>
        </div>

        {/* Summary figures */}
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-xl border border-[rgba(238,240,245,0.08)] bg-[#161a24] px-3.5 py-3">
            <p className="text-xs text-[#7a8296]">Projected revenue</p>
            <p className="mt-1 font-mono text-lg sm:text-xl font-medium tabular-nums text-[#eef0f5]" data-testid="hero-total-revenue">
              {formatDollars(summary.totalRevenue)}
            </p>
          </div>
          <div className="rounded-xl border border-[rgba(238,240,245,0.08)] bg-[#161a24] px-3.5 py-3">
            <p className="text-xs text-[#7a8296]">Net profit</p>
            <p className="mt-1 font-mono text-lg sm:text-xl font-medium tabular-nums text-[#4cc38a]" data-testid="hero-total-profit">
              {formatDollars(summary.totalProfit)}
            </p>
          </div>
          <div className="rounded-xl border border-[rgba(238,240,245,0.08)] bg-[#161a24] px-3.5 py-3">
            <p className="text-xs text-[#7a8296]">Average margin</p>
            <p className="mt-1 font-mono text-lg sm:text-xl font-medium tabular-nums text-[#f59e0b]" data-testid="hero-avg-margin">
              {summary.avgMargin}%
            </p>
          </div>
        </div>

        {/* Interactive 6-month column chart */}
        <div className="rounded-xl border border-[rgba(238,240,245,0.08)] bg-[#0b0d14] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-xs">
            <span className="text-[#a3a9b8]">
              Selected period: <span className="font-mono text-[#eef0f5]">{activePoint.month}</span>
            </span>
            <div className="flex items-center gap-4 font-mono tabular-nums">
              <span className="text-[#a3a9b8]">Rev {formatDollars(activePoint.revenue)}</span>
              <span className="text-[#7a8296]">Exp {formatDollars(activePoint.expenses)}</span>
              <span className="text-[#f59e0b]">Net {formatDollars(activePoint.profit)}</span>
            </div>
          </div>

          <div className="grid grid-cols-6 gap-2 items-end h-36 pt-2 border-b border-[rgba(238,240,245,0.08)] pb-2">
            {forecast.map((pt, idx) => {
              const revPct = Math.max(14, Math.round((pt.revenue / maxRevenue) * 100));
              const expPct = Math.max(8, Math.round((pt.expenses / maxRevenue) * 100));
              const isSelected = idx === selectedMonthIdx;
              return (
                <button
                  key={pt.month}
                  type="button"
                  onClick={() => setSelectedMonthIdx(idx)}
                  onMouseEnter={() => setSelectedMonthIdx(idx)}
                  aria-label={`Inspect ${pt.month} forecast: revenue ${formatDollars(pt.revenue)}, net profit ${formatDollars(pt.profit)}`}
                  className={`group flex flex-col items-center justify-end h-full rounded-md px-1 pt-1 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b] ${
                    isSelected ? 'bg-[#1a1e28]' : 'hover:bg-[#141822]'
                  }`}
                >
                  <div className="w-full flex items-end justify-center gap-1 flex-1">
                    <span
                      className={`w-2.5 sm:w-3 rounded-t-sm transition-[height,background-color] duration-200 ${
                        isSelected ? 'bg-[#f59e0b]' : 'bg-[#f59e0b]/60 group-hover:bg-[#f59e0b]/85'
                      }`}
                      style={{ height: `${revPct}%` }}
                    />
                    <span
                      className="w-2.5 sm:w-3 rounded-t-sm bg-[#2c3345] transition-[height] duration-200"
                      style={{ height: `${expPct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-6 gap-2 pt-2 text-center">
            {forecast.map((pt, idx) => (
              <span
                key={pt.month}
                className={`font-mono text-xs ${
                  idx === selectedMonthIdx ? 'text-[#eef0f5]' : 'text-[#7a8296]'
                }`}
              >
                {pt.month}
              </span>
            ))}
          </div>
        </div>

        {/* Live ledger snippet with source filter */}
        <div className="rounded-xl border border-[rgba(238,240,245,0.08)] bg-[#0b0d14] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span className="text-xs font-medium text-[#eef0f5]">Recent ledger entries</span>
            <div className="flex items-center gap-1">
              {SOURCE_FILTERS.map((src) => {
                const active = sourceFilter === src;
                return (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setSourceFilter(src)}
                    className={`h-7 rounded px-2 text-xs transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b] ${
                      active
                        ? 'bg-[#1a1e28] text-[#eef0f5]'
                        : 'text-[#7a8296] hover:text-[#eef0f5]'
                    }`}
                  >
                    {src}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="divide-y divide-[rgba(238,240,245,0.08)]">
            {filteredTxns.map((txn) => (
              <div key={txn.id} className="flex items-center gap-3 py-2 text-xs">
                <span className="font-mono text-[#7a8296] w-20 flex-shrink-0">{txn.date}</span>
                <span className="text-[#a3a9b8] flex-1 truncate">{txn.description}</span>
                <span
                  className={`font-mono tabular-nums flex-shrink-0 ${
                    txn.amount >= 0 ? 'text-[#4cc38a]' : 'text-[#eef0f5]'
                  }`}
                >
                  {formatDollars(txn.amount)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
