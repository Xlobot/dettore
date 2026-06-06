// src/app/layout.tsx — Root layout
import type { Metadata } from 'next';
import './globals.css';
import Sidebar from '@/components/Sidebar';

export const metadata: Metadata = {
  title: 'Dettore — AI Finance Management Platform',
  description:
    'Dettore is an AI-powered finance management platform with real-time KPIs, predictive P&L analysis, Socket.io chatbot, and integrations with Shopify, Xero, and QuickBooks.',
  keywords: 'finance, AI, KPI, P&L, Shopify, Xero, QuickBooks, financial management',
  authors: [{ name: 'Dettore Team' }],
  openGraph: {
    title: 'Dettore — AI Finance Management Platform',
    description: 'AI-driven finance: real-time KPIs, predictive forecasting, and integrated financial insights.',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="hero-bg min-h-screen">
        <div className="flex min-h-screen">
          <Sidebar />
          <main className="flex-1 ml-64 min-h-screen">
            <div className="px-8 py-8 max-w-7xl">
              {children}
            </div>
          </main>
        </div>
      </body>
    </html>
  );
}
