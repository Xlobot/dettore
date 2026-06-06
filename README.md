# Dettore — AI-Powered Finance Management Platform

> A premium, AI-driven financial platform with real-time KPIs, predictive P&L forecasting, Socket.io chatbot, and integrations with Shopify, Xero, and QuickBooks.

![Dettore Dashboard](https://img.shields.io/badge/Next.js-15-black?style=flat-square&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=flat-square&logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-3-38bdf8?style=flat-square&logo=tailwindcss)
![Socket.io](https://img.shields.io/badge/Socket.io-4-white?style=flat-square&logo=socket.io)
![Clerk](https://img.shields.io/badge/Clerk-6-6c47ff?style=flat-square&logo=clerk)

---

## Features

- 📊 **Interactive Dashboard** — Real-time KPI cards with sparklines, area charts, bar charts, and pie charts
- 📈 **Predictive P&L** — Live forecast sliders (growth rate, expense rate, seasonal factors) with historical/projected overlay
- 🤖 **AI Financial Chatbot** — Socket.io real-time streaming with markdown rendering and request cancellation
- 🔗 **Platform Integrations** — Shopify, Xero, QuickBooks with animated connection states
- 🔐 **Clerk Authentication** — OAuth 2.0 with demo fallback mode
- 🧪 **Jest Unit Tests** — Full test suite for UI components
- 📚 **Storybook** — Interactive component library

---

## Tech Stack

| Category | Technology |
|----------|-----------|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript 5 |
| Styling | Tailwind CSS 3 |
| Charts | Recharts |
| Real-time | Socket.io |
| Auth | Clerk |
| Markdown | react-markdown + remark-gfm |
| Icons | Lucide React |
| Testing | Jest + Testing Library |
| Storybook | Storybook 8 |

---

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Set up Environment Variables

```bash
cp .env.local.example .env.local
# Edit .env.local and add your Clerk API keys
```

### 3. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### 4. Run Tests

```bash
npm test
```

### 5. Launch Storybook

```bash
npm run storybook
```

Open [http://localhost:6006](http://localhost:6006)

---

## Project Structure

```
src/
├── app/
│   ├── layout.tsx          # Root layout with Clerk + Sidebar
│   ├── page.tsx            # Main Dashboard
│   ├── pnl/page.tsx        # Predictive P&L Workspace
│   ├── integrations/page.tsx  # Integration Manager
│   ├── chatbot/page.tsx    # AI Chatbot (Socket.io)
│   └── globals.css         # Global styles
├── components/
│   ├── Sidebar.tsx         # Navigation sidebar
│   ├── KpiCard.tsx         # KPI metric card with sparkline
│   └── KpiCard.stories.tsx # Storybook stories
└── lib/
    ├── mockData.ts         # Simulated financial data
    ├── prediction.ts       # P&L forecasting algorithms
    └── socket-server.ts    # WebSocket server handler
__tests__/
└── KpiCard.test.tsx        # Jest unit tests
.storybook/
├── main.ts                 # Storybook config
└── preview.ts              # Global decorators
server.js                   # Custom Express + Socket.io server
```

---

## Architecture

```
Browser (Next.js)
    │
    ├── HTTP  → Next.js App Router (pages, API routes)
    └── WS    → Socket.io (real-time chatbot streaming)
            │
            └── Custom Express server (server.js)
                    ├── handles: Next.js requests
                    └── handles: Socket.io events
                            ├── send_query
                            ├── stream_chunk
                            ├── stream_end
                            └── cancel_request
```

---

## License

MIT © Dettore Team
