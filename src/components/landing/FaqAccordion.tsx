// src/components/landing/FaqAccordion.tsx — Accessible keyboard-friendly FAQ list
'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQS = [
  {
    id: 'sources',
    question: 'Which accounting and commerce platforms sync out of the box?',
    answer:
      'Dettore connects to Shopify, Xero, and QuickBooks using OAuth 2.0 read-only scopes, normalizing revenue, payroll, refunds, and infrastructure expenses into a single monthly ledger.',
  },
  {
    id: 'forecasting',
    question: 'How does the P&L forecast calculate projected revenue and margin?',
    answer:
      'Projections compound monthly revenue and expense growth rates from the latest closed month while applying per-month seasonal weights scaled by your selected seasonal factor.',
  },
  {
    id: 'scaling',
    question: 'How does real-time streaming scale across multiple server instances?',
    answer:
      'When REDIS_URL is configured, the Socket.io server attaches @socket.io/redis-adapter to fan out streaming events across replicas, paired with /healthz drain states and SIGTERM graceful shutdown.',
  },
  {
    id: 'security',
    question: 'What security protections are enforced on the server?',
    answer:
      'Responses include Content-Security-Policy, HSTS in production, X-Frame-Options: DENY, and nosniff headers. WebSocket endpoints enforce explicit origin allowlists, 16 KB frame caps, query validation, and per-socket rate limiting.',
  },
];

export default function FaqAccordion() {
  const [openId, setOpenId] = useState<string | null>(FAQS[0].id);

  return (
    <section className="py-20 border-t border-[rgba(238,240,245,0.08)]">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-4 space-y-3">
          <p className="font-mono text-xs text-[#f59e0b]">Questions</p>
          <h2 className="text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-[#eef0f5]">
            Operational details
          </h2>
          <p className="text-sm text-[#a3a9b8]">
            Technical answers covering data models, scaling, and production security.
          </p>
        </div>

        <div className="lg:col-span-8 divide-y divide-[rgba(238,240,245,0.08)] rounded-2xl border border-[rgba(238,240,245,0.08)] bg-[#11141c]">
          {FAQS.map((item) => {
            const isOpen = openId === item.id;
            return (
              <div key={item.id}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`faq-panel-${item.id}`}
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  className="flex w-full min-h-[52px] items-center justify-between gap-4 px-5 py-3.5 text-left text-sm font-medium text-[#eef0f5] hover:bg-[#161a24] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b]"
                >
                  <span>{item.question}</span>
                  <ChevronDown
                    size={16}
                    strokeWidth={1.5}
                    aria-hidden="true"
                    className={`flex-shrink-0 text-[#7a8296] transition-transform duration-150 ${
                      isOpen ? 'rotate-180 text-[#eef0f5]' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div
                    id={`faq-panel-${item.id}`}
                    className="px-5 pb-4 text-sm leading-relaxed text-[#a3a9b8]"
                  >
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
