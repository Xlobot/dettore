// src/app/layout.tsx — Root layout with offline-safe font stack
import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Dettore — Live P&L Forecasting and Ledger Intelligence',
  description:
    'Dettore unifies Shopify, Xero, and QuickBooks into real-time KPIs, scenario-driven P&L forecasts, and streaming financial analysis.',
  keywords: 'finance, KPI, P&L forecast, cash runway, Shopify, Xero, QuickBooks, financial management',
  authors: [{ name: 'Dettore Team' }],
  openGraph: {
    title: 'Dettore — Live P&L Forecasting and Ledger Intelligence',
    description: 'Real-time KPIs, scenario-driven P&L projections, and unified accounting integrations.',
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
      <body className="min-h-screen bg-[#0b0d14] text-[#eef0f5] font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
