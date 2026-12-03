# Dettore — Live P&L Forecasting and Ledger Intelligence

> A production-hardened financial management platform with an interactive landing workbench, real-time KPIs, predictive P&L forecasting, Socket.io streaming assistant, signed session auth, and OAuth 2.0 integrations for Shopify, Xero, and QuickBooks.

![Dettore Dashboard](https://img.shields.io/badge/Next.js-15.5-black?style=flat-square&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=flat-square&logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-3-38bdf8?style=flat-square&logo=tailwindcss)
![Socket.io](https://img.shields.io/badge/Socket.io-4-white?style=flat-square&logo=socket.io)

---

## Live Demo & Screenshots

![Dettore Live Walkthrough Preview](./docs/demo.gif)

> **Full 2-minute walkthrough video (1280×720 MP4):** [Watch or download `docs/demo.mp4`](./docs/demo.mp4)

### Screenshots

| Landing Hero & Live Workbench | Expansion Scenario & Month Inspection |
|---|---|
| ![Landing Hero](./docs/screenshots/01-landing-hero.png) | ![Hero Workbench Expansion](./docs/screenshots/02-workbench-expansion.png) |

| Omkar Sign-In (`/sign-in`) | Financial Dashboard (`/dashboard`) |
|---|---|
| ![Sign In](./docs/screenshots/06-sign-in-omkar.png) | ![Dashboard KPIs](./docs/screenshots/07-dashboard-kpis.png) |

| Predictive P&L Forecast (`/pnl`) | Integrations Manager (`/integrations`) |
|---|---|
| ![Predictive P&L](./docs/screenshots/09-pnl-forecast.png) | ![Integrations](./docs/screenshots/10-integrations.png) |

| Ledger AI Streaming (`/chatbot`) | Signed-In Profile Settings (`/settings`) |
|---|---|
| ![Ledger AI Chatbot](./docs/screenshots/11-ledger-ai-chat.png) | ![Profile Settings](./docs/screenshots/12-settings-profile.png) |

---

## Features

- **Interactive Landing Page (`/`)** — Asymmetric split hero with a live 6-month P&L forecast workbench, ledger source filtering, streaming query preview, and accessible FAQ.
- **Financial Dashboard (`/dashboard`)** — Real-time KPI cards with sparklines, revenue vs. net profit area chart, cash-flow bar chart, expense breakdown, transaction feed (`/api/ledger`), and JSON export.
- **Predictive P&L (`/pnl`)** — Interactive 1–24 month forecast sliders (revenue growth, expense growth, seasonal factor) with disambiguated historical/forecast overlays.
- **Ledger AI Chatbot (`/chatbot`)** — Socket.io real-time token streaming with markdown tables, per-request cancellation, query validation, and per-socket rate limiting.
- **Platform Integrations (`/integrations`)** — OAuth 2.0 flows for **Shopify**, **Xero**, and **QuickBooks**, single-store Shopify Custom App token support, verified Shopify webhooks (`/api/webhooks/shopify`), AES-256-GCM encrypted token storage, and 1-click Demo Mode.
- **Profile & Session Authentication (`/sign-in`, `/settings`)** — Salted `scrypt` password hashing, HMAC-SHA256 `HttpOnly` session cookies (`dettore_session`), profile editing, and a seeded **Omkar** profile (`usr_omkar`).
- **Jest Unit & Integration Tests** — 6 test suites (`38` tests) covering UI components, forecasting math, Socket.io security/rate limiting, integrations crypto/OAuth/store, and auth.
- **Storybook** — Component catalog for `KpiCard`.

---

## Tech Stack

| Category | Technology |
|----------|-----------|
| Framework | Next.js 15.5 (App Router, SWC) |
| Language | TypeScript 5 |
| Styling & Type | Tailwind CSS 3, IBM Plex Sans & IBM Plex Mono |
| Charts | Recharts |
| Real-time | Socket.io + `@socket.io/redis-adapter` |
| Auth & Crypto | Node `crypto` (`scrypt`, HMAC-SHA256 cookies, AES-256-GCM tokens) |
| Markdown | `react-markdown` + `remark-gfm` |
| Icons | Lucide React |
| Testing | Jest (`next/jest`) + Testing Library |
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
```

Optional environment variables in `.env.local`:
- `AUTH_SESSION_SECRET` — Secret for signing `HttpOnly` session cookies (`SEED_USER_PASSWORD` sets the seeded profile password, defaulting to `Omkar@2026`).
- `TOKEN_ENCRYPTION_KEY` — 32-byte hex key for AES-256-GCM encryption of OAuth access/refresh tokens.
- `SHOPIFY_API_KEY`, `SHOPIFY_API_SECRET` (or `SHOPIFY_SHOP_DOMAIN` + `SHOPIFY_ADMIN_ACCESS_TOKEN` for a single-store Custom App).
- `XERO_CLIENT_ID`, `XERO_CLIENT_SECRET`.
- `QUICKBOOKS_CLIENT_ID`, `QUICKBOOKS_CLIENT_SECRET`, `QUICKBOOKS_ENVIRONMENT`.

### 3. Run the Server

Development:
```bash
npm run dev
```

Production build & start:
```bash
npm run build
npm start
```

Open [http://localhost:3000](http://localhost:3000):
- **Landing page:** `/`
- **Sign in:** `/sign-in` (seeded profile: `omkar@dettore.ai` / `Omkar@2026`, or create a new profile)
- **Workspace:** `/dashboard`, `/pnl`, `/integrations`, `/chatbot`, `/settings`

### 4. Run Tests, Lint, and Typecheck

```bash
npm test
npm run lint
npx tsc --noEmit
```

### 5. Launch Storybook

```bash
npm run storybook
```

Open [http://localhost:6006](http://localhost:6006).

---

## Project Structure

```text
src/
├── app/
│   ├── layout.tsx                        # Root layout and typography
│   ├── page.tsx                          # Public Landing Page (Server Component)
│   ├── globals.css                       # Unified Ink & Amber design tokens
│   ├── sign-in/page.tsx                  # Profile sign-in and registration
│   ├── (app)/
│   │   ├── layout.tsx                    # Authenticated workspace shell + Sidebar
│   │   ├── dashboard/page.tsx            # Financial Dashboard
│   │   ├── pnl/page.tsx                  # Predictive P&L Workspace
│   │   ├── integrations/page.tsx         # Shopify, Xero & QuickBooks Manager
│   │   ├── chatbot/page.tsx              # Ledger AI Streaming Chatbot
│   │   └── settings/page.tsx             # Profile Editor & Preferences
│   └── api/
│       ├── auth/{login,register,logout,me,profile}/route.ts
│       ├── integrations/route.ts
│       ├── integrations/[provider]/{connect,callback,sync,disconnect}/route.ts
│       ├── webhooks/shopify/route.ts     # HMAC-verified Shopify webhook receiver
│       ├── ledger/route.ts               # Unified synced ledger snapshot
│       └── health/route.ts               # App Router health probe
├── components/
│   ├── Sidebar.tsx                       # Authenticated workspace navigation
│   ├── KpiCard.tsx                       # KPI metric card with sparkline
│   ├── KpiCard.stories.tsx               # Storybook stories
│   └── landing/
│       ├── LandingNav.tsx                # Top navigation bar
│       ├── HeroWorkbench.tsx             # Live 6-month P&L & ledger preview
│       ├── AssistantPreview.tsx          # Interactive finance query preview
│       └── FaqAccordion.tsx              # Accessible FAQ accordion
└── lib/
    ├── auth/{session.ts,store.ts,server.ts}
    ├── integrations/{crypto.ts,store.ts,providers.ts}
    ├── mockData.ts                       # Demo financial dataset
    ├── prediction.ts                     # P&L forecasting algorithms
    ├── socket-core.js                    # Shared Socket.io validation, rate limiting & streaming
    └── socket-server.ts                  # Typed WebSocket server wrapper
__tests__/
├── auth.test.ts                          # Auth, scrypt, and Omkar profile tests
├── integrations.test.ts                  # Crypto, HMAC, OAuth, and store tests
├── KpiCard.test.tsx                      # KPI card component tests
├── landing.test.tsx                      # Landing page interactive UI tests
├── prediction.test.ts                    # P&L forecasting unit tests
└── socket-server.test.ts                 # Socket.io security & concurrency tests
.storybook/
├── main.ts                               # Storybook config
└── preview.ts                            # Global decorators
docs/
├── demo.mp4                              # 2-minute narrated walkthrough video
├── demo.gif                              # Looping README preview GIF
└── screenshots/                          # 12 verified walkthrough screenshots
Dockerfile                                # Multi-stage production container
server.js                                 # Hardened Node HTTP + Socket.io server
```

---

## Architecture

```text
Browser (Next.js App Router)
    │
    ├── HTTP  → Next.js pages, /api/auth/*, /api/integrations/*, /api/webhooks/shopify, /api/health
    └── WS    → Socket.io (token streaming, query validation, 20 req/min rate limit, 16 KB frame cap)
            │
            └── Hardened Node HTTP server (server.js)
                    ├── /healthz         → readiness & liveness probe (503 while draining)
                    ├── Security headers → CSP, HSTS (prod), X-Frame-Options: DENY, nosniff
                    ├── CORS allowlist   → ALLOWED_ORIGINS / NEXT_PUBLIC_APP_URL
                    ├── Redis adapter    → optional horizontal scaling via REDIS_URL
                    └── Graceful drain   → SIGTERM / SIGINT handler
```

---

## Production Deployment

1. Configure required production environment variables (see `.env.local.example`):
   - `AUTH_SESSION_SECRET` and `TOKEN_ENCRYPTION_KEY` (32-byte hex).
   - `ALLOWED_ORIGINS`: comma-separated origins allowed for Socket.io CORS.
   - `REDIS_URL`: optional Redis URL to enable `@socket.io/redis-adapter` across multiple replicas.
   - `HOST=0.0.0.0` and `PORT=3000`.
   - OAuth credentials for `SHOPIFY_*`, `XERO_*`, and `QUICKBOOKS_*` with callbacks pointed at `<your-origin>/api/integrations/<provider>/callback`.
2. Build and start locally:
   ```bash
   npm run build
   npm start
   ```
3. Or build and run with Docker:
   ```bash
   docker build -t dettore .
   docker run -p 3000:3000 \
     -e AUTH_SESSION_SECRET=replace-with-32-plus-char-secret \
     -e TOKEN_ENCRYPTION_KEY=replace-with-64-hex-chars \
     -e ALLOWED_ORIGINS=https://your-domain.com \
     dettore
   ```
   Liveness/readiness probes are exposed at `/healthz` and `/api/health`.

---

## License

MIT © Dettore Team
