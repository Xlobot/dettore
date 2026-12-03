// src/components/landing/AssistantPreview.tsx — Interactive financial query preview
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, MessageSquareText } from 'lucide-react';

interface QuerySample {
  id: string;
  prompt: string;
  title: string;
  summary: string;
  rows: Array<{ label: string; value: string; delta: string; positive?: boolean }>;
}

const QUERY_SAMPLES: QuerySample[] = [
  {
    id: 'forecast',
    prompt: 'Next quarter forecast',
    title: '3-month P&L projection',
    summary: 'Modeled from 11.4% monthly revenue growth and historical seasonal weights.',
    rows: [
      { label: 'January revenue', value: '$260,000', delta: '+11.1% vs Dec', positive: true },
      { label: 'February revenue', value: '$289,000', delta: '+11.2% vs Jan', positive: true },
      { label: 'March revenue', value: '$321,000', delta: '+11.1% vs Feb', positive: true },
      { label: 'Projected March net profit', value: '$209,000', delta: '65.1% margin', positive: true },
    ],
  },
  {
    id: 'expenses',
    prompt: 'Expense breakdown',
    title: 'Current month operating spend',
    summary: 'Total expenses are $98,000 across payroll, acquisition, infrastructure, and tools.',
    rows: [
      { label: 'Payroll', value: '$42,000', delta: '42.9% of spend' },
      { label: 'Marketing', value: '$18,500', delta: '18.9% of spend' },
      { label: 'Infrastructure', value: '$12,200', delta: '12.4% of spend' },
      { label: 'Legal, SaaS & other', value: '$25,300', delta: '25.8% of spend' },
    ],
  },
  {
    id: 'cashflow',
    prompt: 'Cash flow and runway',
    title: 'Liquidity and obligations',
    summary: 'Net cash flow is $121,000 this month with 18 months of runway at current burn.',
    rows: [
      { label: '3-month average cash flow', value: '$84,000', delta: 'per month', positive: true },
      { label: '6-month average cash flow', value: '$72,000', delta: 'per month', positive: true },
      { label: 'Upcoming tax & AWS obligations', value: '$62,900', delta: 'scheduled Jun' },
      { label: 'Projected month-end balance', value: '$847,200', delta: '+14.3% vs May', positive: true },
    ],
  },
  {
    id: 'shopify',
    prompt: 'Shopify performance',
    title: 'Storefront ledger sync',
    summary: '14,823 orders synced from Shopify with a 98.2% fulfillment rate.',
    rows: [
      { label: 'Gross monthly sales', value: '$456,280', delta: '+12.4% vs last month', positive: true },
      { label: 'Refunds processed', value: '-$12,400', delta: '2.7% refund rate' },
      { label: 'Electronics category', value: '$142,000', delta: 'top category', positive: true },
      { label: 'Apparel category', value: '$98,000', delta: 'second category' },
    ],
  },
];

export default function AssistantPreview() {
  const [selectedId, setSelectedId] = useState<string>(QUERY_SAMPLES[0].id);
  const current = QUERY_SAMPLES.find((q) => q.id === selectedId) ?? QUERY_SAMPLES[0];

  return (
    <section id="assistant" className="py-20 border-t border-[rgba(238,240,245,0.08)]">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-5">
          <p className="font-mono text-xs text-[#f59e0b]">Streaming ledger assistant</p>
          <h2 className="text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-[#eef0f5]">
            Ask direct questions against your synced books
          </h2>
          <p className="text-sm sm:text-base leading-relaxed text-[#a3a9b8]">
            Dettore streams structured financial tables over WebSockets with per-request cancellation,
            payload validation, and rate limiting built in.
          </p>

          <div className="space-y-2 pt-2" role="tablist" aria-label="Sample finance queries">
            {QUERY_SAMPLES.map((sample) => {
              const active = sample.id === selectedId;
              return (
                <button
                  key={sample.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedId(sample.id)}
                  className={`flex w-full h-11 items-center gap-3 rounded-lg border px-4 text-left text-sm transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b] ${
                    active
                      ? 'border-[#f59e0b]/50 bg-[#1a1e28] text-[#eef0f5]'
                      : 'border-[rgba(238,240,245,0.08)] bg-[#11141c] text-[#a3a9b8] hover:text-[#eef0f5] hover:bg-[#161a24]'
                  }`}
                >
                  <MessageSquareText
                    size={16}
                    strokeWidth={1.5}
                    aria-hidden="true"
                    className={active ? 'text-[#f59e0b]' : 'text-[#7a8296]'}
                  />
                  <span className="flex-1">{sample.prompt}</span>
                </button>
              );
            })}
          </div>

          <div className="pt-2">
            <Link
              href="/chatbot"
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-[rgba(238,240,245,0.08)] bg-[#1a1e28] px-4 text-sm font-medium text-[#eef0f5] hover:bg-[#232837] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b]"
            >
              Open live chatbot
              <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-[rgba(238,240,245,0.08)] bg-[#11141c] overflow-hidden">
          <div className="flex items-center justify-between border-b border-[rgba(238,240,245,0.08)] px-5 py-3.5 bg-[#0e1118]">
            <span className="text-xs font-medium text-[#eef0f5]">{current.title}</span>
            <span className="font-mono text-xs text-[#7a8296]">Socket.io stream</span>
          </div>

          <div className="p-6 space-y-5">
            <p className="text-sm text-[#a3a9b8] leading-relaxed">{current.summary}</p>

            <div className="rounded-xl border border-[rgba(238,240,245,0.08)] bg-[#0b0d14] divide-y divide-[rgba(238,240,245,0.08)]">
              {current.rows.map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                  <span className="text-[#a3a9b8]">{row.label}</span>
                  <div className="flex items-center gap-4 text-right">
                    <span className="font-mono text-xs text-[#7a8296] hidden sm:inline">
                      {row.delta}
                    </span>
                    <span
                      className={`font-mono font-medium tabular-nums ${
                        row.positive ? 'text-[#4cc38a]' : 'text-[#eef0f5]'
                      }`}
                    >
                      {row.value}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
