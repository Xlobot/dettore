// src/app/page.tsx — Dettore Landing Page (Server Component with interactive client islands)
import Link from 'next/link';
import {
  ArrowRight,
  GitBranch,
  Layers,
  Lock,
  Radio,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import LandingNav from '@/components/landing/LandingNav';
import HeroWorkbench from '@/components/landing/HeroWorkbench';
import AssistantPreview from '@/components/landing/AssistantPreview';
import FaqAccordion from '@/components/landing/FaqAccordion';
import { financialSummary } from '@/lib/mockData';
import { getCurrentUser } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

const CAPABILITIES = [
  {
    icon: Layers,
    title: 'Unified ledger ingestion',
    description:
      'Normalize Shopify orders and refunds, Xero invoices, and QuickBooks payroll into one consistent monthly cash and accrual view.',
  },
  {
    icon: SlidersHorizontal,
    title: 'Compound P&L modeling',
    description:
      'Test revenue growth, operating expense inflation, and seasonal variance across a 1 to 24 month horizon with instant margin readouts.',
  },
  {
    icon: Radio,
    title: 'Streaming WebSocket queries',
    description:
      'Run token-streamed financial lookups over Socket.io with per-request cancellation, query validation, and Redis replica fan-out.',
  },
];

const SECURITY_CONTROLS = [
  {
    icon: ShieldCheck,
    title: 'Strict transport and CSP headers',
    detail: 'HSTS, X-Frame-Options: DENY, nosniff, and locked Content-Security-Policy on every route.',
  },
  {
    icon: Lock,
    title: 'WebSocket origin and rate limits',
    detail: 'Explicit ALLOWED_ORIGINS checks, 16 KB frame limit, and 20 req/min sliding window per socket.',
  },
  {
    icon: GitBranch,
    title: 'Multi-replica readiness',
    detail: 'Optional REDIS_URL pub/sub adapter, /healthz drain states, and graceful SIGTERM shutdown.',
  },
];

export default async function LandingPage() {
  const user = await getCurrentUser();

  return (
    <div className="min-h-screen bg-[#0b0d14] text-[#eef0f5]">
      <LandingNav initialUser={user} />

      <main className="mx-auto max-w-[1280px] px-4 sm:px-8">
        {/* Asymmetric Split Hero */}
        <section className="py-12 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-5 space-y-6">
              <p className="font-mono text-xs text-[#f59e0b]">
                Shopify · Xero · QuickBooks
              </p>

              <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-medium leading-[1.05] tracking-[-0.03em] text-[#eef0f5]">
                Live P&amp;L and cash runway from your real books
              </h1>

              <p className="max-w-xl text-base sm:text-lg leading-relaxed text-[#a3a9b8]">
                Dettore consolidates storefront sales, invoices, and payroll into one workspace so
                finance teams can track margins and model scenarios in real time.
              </p>

              {/* Two actions max per unslop */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/dashboard"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-[#f59e0b] px-5 text-sm font-medium text-[#0b0d14] hover:bg-[#fbbf24] active:scale-[0.98] transition-[background-color,transform] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b]"
                >
                  Open workspace
                  <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" />
                </Link>
                <a
                  href="#workbench"
                  className="inline-flex h-12 items-center justify-center rounded-lg border border-[rgba(238,240,245,0.08)] bg-[#1a1e28] px-5 text-sm font-medium text-[#eef0f5] hover:bg-[#232837] active:scale-[0.98] transition-[background-color,transform] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b]"
                >
                  Adjust live model
                </a>
              </div>

              {/* Quiet baseline ledger facts */}
              <dl className="grid grid-cols-3 gap-4 pt-6 border-t border-[rgba(238,240,245,0.08)]">
                <div>
                  <dt className="text-xs text-[#7a8296]">Annual run rate</dt>
                  <dd className="mt-1 font-mono text-lg font-medium tabular-nums text-[#eef0f5]">
                    ${(financialSummary.arr / 1_000_000).toFixed(2)}M
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#7a8296]">Cash runway</dt>
                  <dd className="mt-1 font-mono text-lg font-medium tabular-nums text-[#eef0f5]">
                    {financialSummary.runway} mo
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#7a8296]">LTV / CAC</dt>
                  <dd className="mt-1 font-mono text-lg font-medium tabular-nums text-[#4cc38a]">
                    {(financialSummary.ltv / financialSummary.cac).toFixed(1)}x
                  </dd>
                </div>
              </dl>
            </div>

            <div className="lg:col-span-7">
              <HeroWorkbench />
            </div>
          </div>
        </section>

        {/* Capabilities */}
        <section className="py-20 border-t border-[rgba(238,240,245,0.08)]">
          <div className="max-w-xl mb-10 space-y-3">
            <p className="font-mono text-xs text-[#f59e0b]">Core workflow</p>
            <h2 className="text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-[#eef0f5]">
              Built for finance operators, not static spreadsheets
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <div
                  key={cap.title}
                  className="rounded-2xl border border-[rgba(238,240,245,0.08)] bg-[#11141c] p-6 space-y-3"
                >
                  <Icon size={18} strokeWidth={1.5} aria-hidden="true" className="text-[#f59e0b]" />
                  <h3 className="text-base font-medium text-[#eef0f5]">{cap.title}</h3>
                  <p className="text-sm leading-relaxed text-[#a3a9b8]">{cap.description}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Interactive Ledger Query Preview */}
        <AssistantPreview />

        {/* Security & Scalability Posture */}
        <section id="security" className="py-20 border-t border-[rgba(238,240,245,0.08)]">
          <div className="max-w-xl mb-10 space-y-3">
            <p className="font-mono text-xs text-[#f59e0b]">Production architecture</p>
            <h2 className="text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-[#eef0f5]">
              Hardened HTTP, WebSocket, and container runtime
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {SECURITY_CONTROLS.map((ctrl) => {
              const Icon = ctrl.icon;
              return (
                <div
                  key={ctrl.title}
                  className="rounded-2xl border border-[rgba(238,240,245,0.08)] bg-[#11141c] p-6 space-y-3"
                >
                  <Icon size={18} strokeWidth={1.5} aria-hidden="true" className="text-[#a3a9b8]" />
                  <h3 className="text-base font-medium text-[#eef0f5]">{ctrl.title}</h3>
                  <p className="text-sm leading-relaxed text-[#a3a9b8]">{ctrl.detail}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* FAQ */}
        <FaqAccordion />

        {/* Final CTA Band */}
        <section className="py-16 border-t border-[rgba(238,240,245,0.08)]">
          <div className="flex flex-wrap items-center justify-between gap-6 rounded-2xl border border-[rgba(238,240,245,0.08)] bg-[#11141c] p-8">
            <div className="space-y-2 max-w-xl">
              <h2 className="text-2xl font-medium tracking-[-0.02em] text-[#eef0f5]">
                Inspect the full workspace
              </h2>
              <p className="text-sm text-[#a3a9b8]">
                Explore the live KPI dashboard, 24-month P&amp;L modeler, integration feed, and Socket.io assistant.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/pnl"
                className="inline-flex h-11 items-center justify-center rounded-lg border border-[rgba(238,240,245,0.08)] bg-[#1a1e28] px-4 text-sm font-medium text-[#eef0f5] hover:bg-[#232837] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b]"
              >
                Open P&amp;L forecast
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#f59e0b] px-5 text-sm font-medium text-[#0b0d14] hover:bg-[#fbbf24] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b]"
              >
                Open dashboard
                <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[rgba(238,240,245,0.08)] py-10">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 px-4 sm:px-8 text-xs text-[#7a8296]">
          <span>Dettore · Finance Management Platform</span>
          <nav aria-label="Footer" className="flex flex-wrap items-center gap-5">
            <Link href="/dashboard" className="hover:text-[#eef0f5] transition-colors">Dashboard</Link>
            <Link href="/pnl" className="hover:text-[#eef0f5] transition-colors">P&amp;L Forecast</Link>
            <Link href="/integrations" className="hover:text-[#eef0f5] transition-colors">Integrations</Link>
            <Link href="/chatbot" className="hover:text-[#eef0f5] transition-colors">AI Chatbot</Link>
            <Link href="/settings" className="hover:text-[#eef0f5] transition-colors">Settings</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
