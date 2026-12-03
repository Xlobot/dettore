# Dettore — Complete Project Study Guide, Pitch & File Reference

> **Purpose of this file:** Read this single document instead of opening 65 separate files. It explains what Dettore does in plain English, how every single file works, why every architectural, security, scalability, and UI decision in our chat was made, plus ready-to-use pitches and interviewer Q&A for last-minute prep.

---

## 1. The Big Picture (In Simple Words)

**Dettore** is a finance management web application for founders and finance teams. Companies normally have their financial numbers scattered across three places:
- **Shopify** (online store sales, orders, refunds)
- **Xero** (invoices, expenses, reconciliation)
- **QuickBooks** (bills, payroll, taxes, accounting)

Dettore brings those three sources into **one unified workspace** where you can:
1. Explore an **interactive Landing Page** (`/`) and test a live 6-month P&L model before even signing in.
2. **Sign in** (`/sign-in`) with a real user profile (**Omkar**, `omkar@dettore.ai`, `usr_omkar`) protected by signed `HttpOnly` session cookies.
3. View your **Financial Dashboard** (`/dashboard`) with KPI cards, sparklines, revenue vs. profit charts, cash flow bars, expense breakdown, and JSON export.
4. Model future business scenarios in **Predictive P&L** (`/pnl`) using live sliders for revenue growth, expense growth, seasonal shifts, and forecast horizon (1–24 months).
5. Connect and sync **Shopify, Xero, and QuickBooks** (`/integrations`) via real OAuth 2.0, a single-store Shopify Custom App token, or 1-click Demo Mode—and receive real-time Shopify order/refund webhooks.
6. Ask financial questions in **Ledger AI** (`/chatbot`), a Socket.io WebSocket chatbot that streams structured markdown tables word-by-word with rate limiting and cancellation.
7. Edit your signed-in profile (`Name`, `Email`, `Role`) in **Settings** (`/settings`).

---

## 2. Your Pitch (Ready for Interviews & Demos)

### 30-Second Elevator Pitch
> "I built **Dettore**, a production-ready financial intelligence platform in Next.js 15, TypeScript, and Socket.io. It unifies Shopify, Xero, and QuickBooks into a single P&L and cash-runway workspace. On the engineering side, I hardened it for real deployment: upgraded Next.js and React against RSC CVE-2025-66478, locked down CSP and CORS, added per-socket rate limiting and Redis pub/sub scaling for WebSockets, built salted scrypt + HMAC cookie authentication, and encrypted third-party OAuth tokens with AES-256-GCM."

### 2-Minute Technical Walkthrough Pitch
1. **Start at `/` (Landing Page):** "The root page is a Next.js Server Component (`8.7 KB` page JS) paired with small client islands. Visitors can immediately drag revenue/expense sliders in `HeroWorkbench`—which runs our real `prediction.ts` compound growth engine—and query sample ledger metrics."
2. **Auth Flow (`/sign-in`):** "Clicking **Open dashboard** checks an `HttpOnly` HMAC-signed session cookie (`dettore_session`). Unauthenticated users are redirected to `/sign-in`, where we verify passwords using Node's `crypto.scryptSync` and `timingSafeEqual` against a seeded profile (`Omkar`)."
3. **Workspace (`/dashboard`, `/pnl`, `/integrations`, `/chatbot`, `/settings`):** "Every workspace page shares one cohesive Ink & Amber design system (`#0b0d14` background, `#11141c` cards, `#f59e0b` accent, `IBM Plex Sans`/`Mono` with tabular numbers). In `/integrations`, if OAuth credentials are configured in `.env.local`, it runs full OAuth 2.0 with CSRF `state` cookies and Shopify HMAC verification; otherwise it falls back cleanly to Demo Mode."
4. **Scalability & Security (`server.js` + `socket-core.js`):** "A custom Node HTTP server wraps Next.js and Socket.io, enforces CSP/HSTS/X-Frame-Options headers, exposes `/healthz` for Kubernetes readiness and graceful `SIGTERM` draining, and optionally attaches `@socket.io/redis-adapter` via `REDIS_URL` so WebSocket streams scale horizontally across replicas."

---

## 3. Everything We Built & Changed (Decisions From This Chat)

1. **Full Bug Scan & Fixes:**
   - Fixed Socket.io `disconnect` leaks (un-cleared `setTimeout` timers) and fixed a cross-client bug where one user disconnecting cancelled everyone else's streams (`activeRequests` is now scoped per socket).
   - Fixed Chatbot demo-mode **Cancel** and **New Chat** buttons (previously dead code when offline), added `requestId` filtering so stale socket chunks can't corrupt newer messages, and fixed stuck streaming UI if WebSocket drops mid-stream.
   - Fixed P&L forecast timeline alignment (`startMonthIndex: 11` after `Dec`), disambiguated duplicate X-axis month labels (`Jan +1y`, `Jan +2y`) so `ReferenceLine` marks the exact boundary, guarded division-by-zero (`NaN`/`Infinity`), and fixed end-of-period ARR math.
   - Fixed QuickBooks being permanently stuck in `syncing`, fixed Jest's invalid `setupFilesAfterFramework` -> `setupFilesAfterEnv`, fixed Windows-incompatible `npm start` script, removed missing `public/` reference in `.storybook/main.ts`, replaced space-containing SVG gradient IDs with React `useId()`, and fixed React DOM warnings in tests.
2. **Production Hardening (Scalability & Security):**
   - Patched `next` (`15.5.29`) and `react`/`react-dom` (`^19.2.1`) for `CVE-2025-66478` / `CVE-2025-55182`, uninstalled unused `express` (which pulled vulnerable `body-parser`/`proxy-addr`/`qs`), and ran `npm audit fix`.
   - Replaced wildcard CORS (`*`) with an `ALLOWED_ORIGINS` allowlist, added `CSP`, `HSTS`, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, disabled `X-Powered-By`, capped WebSocket frames to `16 KB`, and added per-socket rate limiting (`20 req/min`), concurrency limits (`3` concurrent requests), input length validation (`1000` chars), and log-injection sanitization.
   - Deduplicated `server.js` and `src/lib/socket-server.ts` into one shared `src/lib/socket-core.js` module, added `/healthz` and `/api/health`, added graceful `SIGTERM`/`SIGINT` draining, added optional `@socket.io/redis-adapter` via `REDIS_URL`, and created a multi-stage non-root `Dockerfile`.
   - Replaced `.babelrc` with `next/jest` so Next.js uses **SWC** for fast builds, and moved Google Fonts into `globals.css` so builds succeed offline without failing on build-time font fetches.
3. **Interactive UI with `ui-ux-pro-max` + `unslop`:**
   - Separated `/` (Landing Page without sidebar) from workspace routes inside `src/app/(app)/` (which render `Sidebar`).
   - Built the landing page using an Ink neutral ramp (`#0b0d14`, `#11141c`, `#1a1e28`), one warm-gold accent (`#f59e0b`), `IBM Plex Sans` + `IBM Plex Mono` (`tabular-nums`), Lucide vector icons, zero emojis/glows/blobs, and removed the pricing section (`PricingSection.tsx`) per your preference.
   - Unified ALL workspace routes (`/dashboard`, `/pnl`, `/integrations`, `/chatbot`, `/settings`, `/sign-in`) to match the Landing Page UI.
4. **Real `Omkar` Profile & Auth:**
   - Replaced the `"Demo User"` placeholder with a real server-backed profile store (`.data/users.json`) seeded with **Omkar** (`usr_omkar`, `omkar@dettore.ai`, `Founder & CFO`, password hashed with salted `scrypt`), `/sign-in` login & registration UI, `/api/auth/*` endpoints, and a live profile editor on `/settings`.
5. **Easy Shopify, Xero & QuickBooks Connections:**
   - Built encrypted OAuth 2.0 routes (`/api/integrations/[provider]/connect`, `callback`, `sync`, `disconnect`), Shopify Custom App token shortcut, HMAC-verified Shopify webhooks (`/api/webhooks/shopify`), AES-256-GCM token encryption, and live `/api/ledger` syncing into `/dashboard` and `/integrations`.

---

## 4. Complete File-by-File Breakdown (Every Single File)

### A. Root Configuration, Server & Deployment
| File | What it does & how it works |
|---|---|
| `server.js` | Custom Node HTTP + Socket.io entry point (`npm run dev` / `npm start`). Applies security headers, serves `/healthz` directly (`200` normally, `503` while draining), enforces `ALLOWED_ORIGINS` CORS, caps WS payload to `16 KB`, connects `@socket.io/redis-adapter` if `REDIS_URL` is set, attaches `socket-core.js`, and handles `SIGTERM`/`SIGINT` graceful shutdown. |
| `next.config.js` | Next.js configuration: enables `reactStrictMode` and `compress`, disables `X-Powered-By` (`poweredByHeader: false`), and applies security headers (`CSP`, `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, `HSTS` in prod) on all routes. |
| `package.json` | Defines project scripts (`dev`, `build`, cross-platform `start`, `lint`, `test`, `storybook`, `build-storybook`) and pinned dependencies (`next@15.5.29`, `react@^19.2.1`, `socket.io`, `@socket.io/redis-adapter`, `redis`, `recharts`, `lucide-react`, etc.). |
| `package-lock.json` | Exact dependency lockfile generated by npm for reproducible installs (`npm ci`). |
| `tsconfig.json` | TypeScript compiler configuration (`strict: true`, `@/*` -> `./src/*`, `allowJs: true` so TS imports `socket-core.js`). |
| `tsconfig.tsbuildinfo` | Auto-generated incremental TypeScript cache file (speeds up `tsc --noEmit`). |
| `next-env.d.ts` | Auto-generated Next.js ambient TypeScript declarations (`/// <reference types="next" />`). |
| `tailwind.config.js` | Tailwind CSS v3 theme: defines Ink surface colors (`#0b0d14`, `#11141c`, `#1a1e28`), amber/semantic brand tokens (`#f59e0b`, `#4cc38a`, `#e5484d`), `IBM Plex Sans` / `IBM Plex Mono` font families, and animations. |
| `postcss.config.js` | Configures PostCSS to run `tailwindcss` and `autoprefixer` on CSS files. |
| `jest.config.js` | Uses `next/jest` (SWC) with `jsdom` environment, `@/*` path mapping, CSS mocking via `fileMock.js`, and test globs matching `__tests__/`. |
| `.eslintrc.json` | ESLint strict Next.js configuration (`next/core-web-vitals`, `next/typescript`) used by `npm run lint`. |
| `.env.local.example` | Template of all environment variables (`AUTH_SESSION_SECRET`, `SEED_USER_PASSWORD`, `TOKEN_ENCRYPTION_KEY`, `ALLOWED_ORIGINS`, `REDIS_URL`, Shopify/Xero/QuickBooks keys, Clerk keys). |
| `.gitignore` | Excludes `node_modules`, `.next/`, `.data/` (local user/integration JSON stores), `storybook-static`, `.env*.local`, and `*.tsbuildinfo` from git. |
| `Dockerfile` | 3-stage Docker build (`deps` -> `builder` -> `runner`): runs `npm run build`, installs production deps only, runs as non-root `nextjs` user, exposes port `3000`, and defines a `HEALTHCHECK` against `/healthz`. |
| `.dockerignore` | Keeps `node_modules`, `.next`, `.git`, and `.env` files out of Docker build context. |
| `README.md` | Project overview, setup steps, architecture diagram, file tree, and Docker deployment guide. |
| `notes.md` | This comprehensive study guide, pitch, file reference, and Q&A document. |

### B. App Router Layouts & Pages (`src/app/`)
| File | What it does & how it works |
|---|---|
| `src/app/layout.tsx` | Root HTML shell (`dark` class, metadata, Google Fonts preconnect, `#0b0d14` body). Does **not** render the sidebar so `/` and `/sign-in` stay full-width. |
| `src/app/globals.css` | Loads `IBM Plex Sans` + `IBM Plex Mono`, defines `@layer base` reset + `prefers-reduced-motion` support, and styles `.glass-card`, `.btn-primary`, `.btn-ghost`, `.nav-link`, `.input-field`, `.markdown-body`, and `.sidebar` in the Ink & Amber theme. |
| `src/app/page.tsx` | **Landing Page (`/`)**: Dynamic Server Component. Reads current user via `getCurrentUser()`, renders `<LandingNav>`, asymmetric hero + `<HeroWorkbench>`, capabilities grid, `<AssistantPreview>`, security posture, `<FaqAccordion>`, CTA band, and footer. |
| `src/app/sign-in/page.tsx` | **Sign-In / Register Page (`/sign-in`)**: Client form with Sign In and Create Profile tabs calling `/api/auth/login` or `/api/auth/register`, plus a 1-click button to populate Omkar's credentials (`omkar@dettore.ai` / `Omkar@2026`). |
| `src/app/(app)/layout.tsx` | **Protected Workspace Shell**: Server Component wrapping `/dashboard`, `/pnl`, `/integrations`, `/chatbot`, `/settings`. Calls `getCurrentUser()`; redirects unauthenticated requests to `/sign-in?next=/dashboard`, and passes the user to `<Sidebar>`. |
| `src/app/(app)/dashboard/page.tsx` | **Dashboard (`/dashboard`)**: Fetches `/api/ledger` on mount and refresh, renders financial summary cards, 6 `<KpiCard>` sparklines, Recharts Revenue vs. Profit area chart (`3M`/`6M`/`12M`), Cash Flow bar chart, 6-slice Expense Breakdown pie chart, JSON export download, and expandable transaction list. |
| `src/app/(app)/pnl/page.tsx` | **Predictive P&L (`/pnl`)**: Interactive sliders for revenue growth (`-10%..50%`), expense growth (`0%..20%`), seasonal factor (`0..2`), and forecast months (`1..24`). Calls `prediction.ts` helpers to plot historical + disambiguated forecast overlay with end-of-period ARR. |
| `src/app/(app)/integrations/page.tsx` | **Integrations (`/integrations`)**: Fetches `/api/integrations`, displays `OAuth Ready` vs `Demo Mode` per provider, provides a Shopify `*.myshopify.com` input, launches `/api/integrations/<provider>/connect`, triggers `POST /sync` and `POST /disconnect`, and updates the Live Transaction Feed. |
| `src/app/(app)/chatbot/page.tsx` | **Ledger AI (`/chatbot`)**: Connects to Socket.io (`NEXT_PUBLIC_SOCKET_URL` or origin), streams markdown responses chunk-by-chunk, validates `requestId` per message, clears `isStreaming` on disconnect/error, and falls back to a cancellable local interval stream when Socket.io is offline. |
| `src/app/(app)/settings/page.tsx` | **Settings (`/settings`)**: Loads signed-in user from `/api/auth/me`, provides a working form (`PATCH /api/auth/profile`) to update `Name`, `Email`, and `Role` (persisting to `.data/users.json` and updating the session cookie), plus preference cards. |

### C. UI Components (`src/components/`)
| File | What it does & how it works |
|---|---|
| `src/components/Sidebar.tsx` | Fixed left navigation (with mobile hamburger drawer), flat Dettore SVG mark, links to `/dashboard`, `/pnl`, `/integrations`, `/chatbot`, `/settings`, ledger status summary, active user profile (`Omkar`, `OM`, `omkar@dettore.ai`), and **Sign out** button calling `POST /api/auth/logout`. |
| `src/components/KpiCard.tsx` | Reusable KPI metric card (`kpi-card`) using `useId()` for collision-free SVG `<linearGradient>` IDs, unit-aware `SparklineTooltip` (`$`, `%`, `K`), and semantic `up`/`down` delta badges. |
| `src/components/KpiCard.stories.tsx` | Storybook 8 stories (`RevenueUp`, `ProfitUp`, `ExpensesDown`, `CashFlowUp`, `ProfitMargin`, `NeutralDelta`) for isolated visual testing of `KpiCard`. |
| `src/components/landing/LandingNav.tsx` | Sticky top bar for `/` showing `Workbench`, `Ledger AI`, `Security`, either `Sign in` or the signed-in user's initials + name (`Omkar`), `Open dashboard` CTA, and mobile drawer. |
| `src/components/landing/HeroWorkbench.tsx` | Interactive 6-month P&L preview in the hero: `Conservative`/`Base case`/`Expansion` tabs, revenue & expense growth sliders, real-time summary figures, clickable 6-month bar comparison chart, and `All`/`Shopify`/`Xero`/`QuickBooks` transaction filter. |
| `src/components/landing/AssistantPreview.tsx` | Interactive query switcher on `/` letting visitors click 4 financial prompts (`Next quarter forecast`, `Expense breakdown`, `Cash flow and runway`, `Shopify performance`) and view structured tabular outputs + link to `/chatbot`. |
| `src/components/landing/FaqAccordion.tsx` | Accessible FAQ accordion (`aria-expanded`, `aria-controls`) explaining integrations, forecast math, Redis scaling, and server security. |

### D. Core Libraries (`src/lib/`)
| File | What it does & how it works |
|---|---|
| `src/lib/mockData.ts` | Baseline TypeScript types (`Transaction`, `MonthlyData`, `KPI`, `Integration`) and realistic 12-month financial dataset + fallback chatbot responses used in Demo Mode and initial states. |
| `src/lib/prediction.ts` | Pure forecasting functions: `linearRegression` (with empty-array guard), `generateForecast` (compound revenue/expense growth + `SEASONAL_WEIGHTS` + `startMonthIndex`), `combineHistoricalAndForecast` (disambiguates duplicate month names like `Jan +1y`), and `calculateForecastSummary` (with zero-revenue guard). |
| `src/lib/socket-core.js` | Shared CommonJS Socket.io engine used by both `server.js` and `socket-server.ts`. Enforces per-socket `activeRequests`, `MAX_QUERY_LENGTH` (`1000`), `MAX_REQUEST_ID_LENGTH` (`128`), `MAX_CONCURRENT_REQUESTS_PER_SOCKET` (`3`), sliding-window rate limit (`20` req / `60s`), `sanitizeForLog`, duplicate-`requestId` race prevention, and disconnect cleanup. |
| `src/lib/socket-server.ts` | Typed TypeScript wrapper re-exporting `setupSocketServer`, `sanitizeForLog`, and limits from `socket-core.js` for Jest tests and TS consumers. |
| `src/lib/auth/session.ts` | Salted `crypto.scryptSync` password hashing + `timingSafeEqual` verification, and HMAC-SHA256 signing/verification for `dettore_session` tokens (7-day TTL) + cookie security option builder. |
| `src/lib/auth/store.ts` | Persistent JSON store (`.data/users.json`) that seeds **Omkar** (`usr_omkar`, `omkar@dettore.ai`, `Founder & CFO`), authenticates logins, registers new users, and updates profiles. |
| `src/lib/auth/server.ts` | Server-side helper `getCurrentUser()` reading `cookies()` from `next/headers`, verifying the HMAC session cookie, and returning the sanitized `PublicUser` (never `passwordHash`). |
| `src/lib/integrations/crypto.ts` | AES-256-GCM `encryptToken`/`decryptToken` (using `TOKEN_ENCRYPTION_KEY`), `normalizeShopDomain` (`*.myshopify.com` SSRF guard), `verifyShopifyOAuthHmac`, and `verifyShopifyWebhookHmac`. |
| `src/lib/integrations/store.ts` | Persistent JSON store (`.data/integrations.json`) holding encrypted tokens, connection metadata, and synced `Transaction[]`, plus `getLedgerSnapshot()` merging live and demo records. |
| `src/lib/integrations/providers.ts` | Readiness checker (`getProviderReadiness`), OAuth URL builders (`buildAuthorizeUrl`), code-for-token exchange (`exchangeOAuthCode` including Xero tenant discovery & QuickBooks `realmId`), and live API syncs (`syncShopifyOrders` GraphQL, `syncXeroInvoices`, `syncQuickBooksInvoices`). |

### E. API Routes (`src/app/api/`)
| File | Endpoint & behavior |
|---|---|
| `src/app/api/auth/login/route.ts` | `POST /api/auth/login`: validates email/password, sets `HttpOnly` `dettore_session` cookie, returns `{ user }`. |
| `src/app/api/auth/register/route.ts` | `POST /api/auth/register`: validates name/email/password, creates user in store, sets cookie, returns `201 { user }`. |
| `src/app/api/auth/logout/route.ts` | `POST /api/auth/logout`: deletes `dettore_session` cookie. |
| `src/app/api/auth/me/route.ts` | `GET /api/auth/me`: returns `{ user }` or `{ user: null }` with `Cache-Control: no-store`. |
| `src/app/api/auth/profile/route.ts` | `PATCH /api/auth/profile`: requires valid session (`401` if missing), updates name/email/role, refreshes cookie. |
| `src/app/api/health/route.ts` | `GET /api/health`: Next.js App Router health check (`{ status: 'ok', uptimeSeconds, timestamp }`). |
| `src/app/api/ledger/route.ts` | `GET /api/ledger`: returns unified `getLedgerSnapshot()` (`connections`, `transactions`, `monthlyData`, `kpis`, `financialSummary`). |
| `src/app/api/integrations/route.ts` | `GET /api/integrations`: returns connection states, env readiness (`configured`, `missingEnvVars`), and synced transactions. |
| `src/app/api/integrations/[provider]/connect/route.ts` | `GET /api/integrations/[provider]/connect`: handles `?demo=1`, Shopify Custom App token shortcut, or OAuth 2.0 redirect with `HttpOnly` CSRF `oauth_state_<provider>` cookie. |
| `src/app/api/integrations/[provider]/callback/route.ts` | `GET /api/integrations/[provider]/callback`: verifies `state` cookie + Shopify `hmac`, exchanges OAuth `code`, runs initial `syncProviderData`, redirects to `/integrations`. |
| `src/app/api/integrations/[provider]/sync/route.ts` | `POST /api/integrations/[provider]/sync`: runs live API sync (or demo refresh) and returns updated connections + transactions. |
| `src/app/api/integrations/[provider]/disconnect/route.ts` | `POST /api/integrations/[provider]/disconnect`: wipes stored encrypted tokens and synced records for that provider. |
| `src/app/api/webhooks/shopify/route.ts` | `POST /api/webhooks/shopify`: verifies `X-Shopify-Hmac-Sha256` against raw request body; handles `orders/create`, `orders/updated`, `refunds/create`, and `app/uninstalled`. |

### F. Tests, Mocks & Storybook (`__tests__/`, `__mocks__/`, `.storybook/`)
| File | What it tests / configures |
|---|---|
| `__tests__/auth.test.ts` | Tests seeded `Omkar` profile, `scrypt` hashing/verification, HMAC session tamper detection, registration, and profile updates (`3` tests). |
| `__tests__/integrations.test.ts` | Tests AES-256-GCM encryption/tamper failure, Shopify domain SSRF checks, OAuth & webhook HMAC verification, encrypted store lifecycle, and OAuth URL building (`6` tests). |
| `__tests__/KpiCard.test.tsx` | Tests `KpiCard` rendering, positive/negative/neutral deltas, CSS classes, sparkline container, and custom `className` with clean SVG mocks (`12` tests). |
| `__tests__/landing.test.tsx` | Tests `HeroWorkbench` scenarios/sliders/source filter, `AssistantPreview` query tabs, and `FaqAccordion` `aria-expanded` state (`4` tests). |
| `__tests__/prediction.test.ts` | Tests `linearRegression` empty guard, `startMonthIndex`, zero-month forecast, 36-month label disambiguation, and zero-revenue summary guard (`5` tests). |
| `__tests__/socket-server.test.ts` | Tests Socket.io per-socket isolation on disconnect, cancellation, duplicate-`requestId` race guard, empty/oversized query rejection, rate limiting, malformed payloads, and `sanitizeForLog` (`7` tests). |
| `__mocks__/fileMock.js` | Empty string stub for CSS imports inside Jest. |
| `.storybook/main.ts` | Storybook 8 `@storybook/nextjs` config loading `../src/**/*.stories.@(js|jsx|mjs|ts|tsx)` with `addon-essentials` & `addon-onboarding`. |
| `.storybook/preview.ts` | Storybook global parameters importing `globals.css` and setting `dettore-dark` (`#0b0d14` / `#0a0f1e`) backgrounds. |

---

## 5. Reviewer & Interview Q&A (Job / Tech Review Prep)

### Architecture & Next.js
**Q1: Why do you have a custom `server.js` instead of just running `next start`?**
> Next.js App Router alone doesn't host a persistent Socket.io WebSocket server for bidirectional streaming and cancellation. Wrapping Next.js inside a Node `http.createServer` in `server.js` lets both HTTP pages/API routes and Socket.io share one port (`3000`) while giving us full control over `/healthz`, HTTP timeouts, security headers, and `SIGTERM` graceful draining.

**Q2: Why did you separate `/` into `src/app/page.tsx` and move the dashboard into `src/app/(app)/`?**
> Using a Next.js route group `(app)` keeps clean URLs (`/dashboard`, `/pnl`, `/integrations`, `/chatbot`, `/settings`) while allowing `(app)/layout.tsx` to enforce authentication and render the `Sidebar`, leaving `/` (Landing Page) and `/sign-in` completely public and sidebar-free.

**Q3: Why is `src/app/page.tsx` a Server Component instead of `'use client'`?**
> Keeping `page.tsx` as a Server Component keeps the landing bundle tiny (`7.66 KB` page JS) and lets us securely read the `HttpOnly` session cookie on the server (`getCurrentUser()`) while pushing interactivity down to small client leaf islands (`HeroWorkbench`, `AssistantPreview`, `FaqAccordion`, `LandingNav`).

---

### Security
**Q4: How are passwords and sessions secured? What prevents cookie forgery?**
> Passwords are never stored in plaintext; `src/lib/auth/session.ts` hashes them with `crypto.scryptSync` and a unique 16-byte random salt per user, verified with `crypto.timingSafeEqual`. Sessions use an `HttpOnly`, `SameSite=Lax` cookie signed with HMAC-SHA256 (`AUTH_SESSION_SECRET`), so any client-side modification invalidates the signature, and `HttpOnly` blocks JavaScript (`XSS`) from reading the cookie.

**Q5: How do you protect third-party OAuth tokens (Shopify, Xero, QuickBooks) at rest and in transit?**
> OAuth flows happen 100% server-side inside `/api/integrations/[provider]/connect` and `/callback`—secrets never enter browser code. Before saving tokens to disk, `encryptToken()` encrypts them with **AES-256-GCM** (random 12-byte IV + authentication tag) using `TOKEN_ENCRYPTION_KEY`. On Shopify callbacks, we verify the `state` CSRF cookie (`timingSafeEqual`), the `hmac` query signature (`verifyShopifyOAuthHmac`), and restrict shop domains with a strict regex (`/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/`) to prevent SSRF/open redirects.

**Q6: How are Shopify webhooks verified?**
> `POST /api/webhooks/shopify` reads the **raw unparsed body** via `await req.text()`, computes HMAC-SHA256 with `SHOPIFY_API_SECRET`, and compares it to `X-Shopify-Hmac-Sha256` using `crypto.timingSafeEqual` before parsing JSON. On `app/uninstalled`, it immediately wipes the shop's stored token.

**Q7: What protects the WebSocket server from abuse or DoS?**
> 1) Strict origin check via `ALLOWED_ORIGINS` (replacing `*`), 2) `maxHttpBufferSize` capped at `16 KB`, 3) Query validation (`1–1000` chars) and `requestId` length cap (`128`), 4) Per-socket concurrency limit (`3`) and sliding-window rate limiter (`20` requests per `60s`), 5) Per-socket request scoping and full timer cleanup on `disconnect`, and 6) `sanitizeForLog()` stripping newlines/control characters to prevent log injection.

**Q8: What dependency vulnerabilities did you find and fix?**
> `npm install` flagged `next@15.3.3` for **CVE-2025-66478** (RSC/App Router RCE via `CVE-2025-55182`), and `npm audit` found critical `proxy-addr` + `body-parser` + `engine.io` + `ws` issues. We upgraded `next` to `15.5.29` and `react`/`react-dom` to `^19.2.1`, removed unused `express` + `@types/express`, and ran `npm audit fix` (cutting production advisories from 13 including 1 critical down to 5 non-server/transitive ones).

---

### Scalability & Production Readiness
**Q9: How does Socket.io scale if you run 5 containers behind a load balancer?**
> Single-node in-memory Socket.io breaks across multiple containers unless rooms/events are synchronized. In `server.js`, setting `REDIS_URL` automatically attaches `@socket.io/redis-adapter` with Redis `pubClient` and `subClient` so WebSocket events fan out across all replicas, and `connectionStateRecovery` preserves state across brief disconnects.

**Q10: How does zero-downtime deployment / Kubernetes rollout work?**
> `server.js` listens for `SIGTERM` and `SIGINT`. When triggered, it sets `isShuttingDown = true` so `/healthz` immediately returns `503` (telling the load balancer to stop sending new traffic), closes Socket.io and Redis clients cleanly, and drains HTTP connections with a 10-second timeout fallback.

**Q11: What would you change before scaling this to 10,000+ concurrent customers?** *(Great senior-level honesty!)*
> Right now, `.data/users.json` and `.data/integrations.json` are local JSON files—great for single-node demos and easy local setup, **not** safe for multi-instance writes or large datasets. In multi-replica production, we would swap `src/lib/auth/store.ts` and `src/lib/integrations/store.ts` to **PostgreSQL** (e.g., Prisma/Drizzle) with per-tenant row scoping, move rate limiting from per-socket memory to **Redis**, add **OAuth refresh token rotation** for Xero/QuickBooks (whose access tokens expire in 30–60 minutes), and wire the `Chatbot` (`socket-core.js`) to a real LLM + database query tool instead of static response templates.

---

### UI / Design & Testing
**Q12: Why did you remove `.babelrc` and switch Jest to `next/jest`?**
> Having `.babelrc` forced Next.js to disable its Rust **SWC** compiler and fall back to slower Babel builds. Switching `jest.config.js` to `next/jest` let us delete `.babelrc`, re-enable SWC (cutting build time cleanly), and run Jest using the same SWC pipeline.

**Q13: Why did you move Google Fonts from `next/font/google` to `globals.css`?**
> `next/font/google` fetches Google Fonts over the network during `next build`, which causes builds to fail in air-gapped CI, Docker builds without internet, or sandboxes. Loading via CSS `@import` in `globals.css` with `system-ui` / `ui-monospace` fallbacks makes `npm run build` 100% deterministic offline while still rendering `IBM Plex Sans` and `IBM Plex Mono` in browsers.

---

## 6. Last-Minute 2-Minute Prep Cheat Sheet

- **Live URL:** `http://localhost:3000`
- **Sign-in URL:** `http://localhost:3000/sign-in`
- **Seeded Profile:** Name: `Omkar` | ID: `usr_omkar` | Email: `omkar@dettore.ai` | Password: `Omkar@2026`
- **Verify everything works before a demo:**
  ```bash
  npm test                 # 6 suites, 37 tests pass
  npm run lint             # 0 warnings, 0 errors
  npx tsc --noEmit         # 0 TypeScript errors
  npm run build            # Next.js 15.5.29 SWC build
  npm start                # Production HTTP + Socket.io server on :3000
  ```
- **Key numbers to remember:**
  - `37` passing tests across `6` suites
  - `Next.js 15.5.29` + `React 19.2.x` (CVE-2025-66478 patched)
  - `AES-256-GCM` for OAuth tokens, `scrypt` + `HMAC-SHA256` for auth cookies
  - `16 KB` max WebSocket frame, `20 req/min` rate limit, `3` max concurrent streams per socket
  - Health probes at `/healthz` (fast Node handler + drain status) and `/api/health`
