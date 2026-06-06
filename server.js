// server.js — Custom Express + Socket.io server wrapping Next.js
if (typeof global !== 'undefined' && global.localStorage) {
  try {
    delete global.localStorage;
  } catch (e) {
    global.localStorage = undefined;
  }
}

const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');
const { Server } = require('socket.io');

const dev = process.env.NODE_ENV !== 'production';
const hostname = 'localhost';
const port = parseInt(process.env.PORT || '3000', 10);

// ── Chatbot response bank ──────────────────────────────────────────────────
const RESPONSES = {
  forecast: `## P&L Forecast — Next 3 Months

Based on your historical growth rate of **11.4% MoM** and seasonal factors:

| Month | Revenue | Expenses | Net Profit |
|-------|---------|----------|------------|
| Jan   | $260K   | $103K    | $157K      |
| Feb   | $289K   | $107K    | $182K      |
| Mar   | $321K   | $112K    | $209K      |

**Key Insights:**
- Revenue is projected to grow **37% QoQ**
- Profit margins should reach **65%** by March
- Cash runway extends to **24 months** at current burn rate

*Confidence interval: 85% based on 12-month historical data.*`,

  shopify: `## Shopify Integration Summary

Your **Shopify** store has been synced successfully:

- 🛍️ **14,823 orders** synced
- 💵 **$456,280** in gross sales this month
- 🔄 **$12,400** in refunds processed
- 📦 **98.2%** fulfillment rate

**Top performing categories:**
1. Electronics — $142K
2. Apparel — $98K
3. Home & Garden — $76K

Last sync: **2 minutes ago**`,

  expenses: `## Expense Breakdown — Current Month

Total Expenses: **$98,000**

| Category | Amount | % of Total |
|----------|--------|------------|
| Payroll | $42,000 | 42.9% |
| Marketing | $18,500 | 18.9% |
| Infrastructure | $12,200 | 12.4% |
| Legal & Compliance | $8,400 | 8.6% |
| SaaS Tools | $7,100 | 7.2% |
| Other | $9,800 | 10.0% |

**Recommendation:** Marketing spend is above industry average (15%). Consider A/B testing campaign efficiency.`,

  cashflow: `## Cash Flow Analysis

**Current Month:** $121,000 net cash flow ✅

**Trend:**
- 3-month avg: **$84,000/month**
- 6-month avg: **$72,000/month**
- YoY growth: **+290%**

**Upcoming obligations:**
- Payroll (Jun 1): $42,000
- AWS Annual Renewal (Jun 15): $38,400
- Tax Quarterly (Jun 30): $24,500

**Projected end-of-month balance:** $847,200`,

  default: `I'm your **Dettore AI Finance Assistant**. I can help you with:

- 📊 **Revenue & expense analysis**
- 📈 **Profit & Loss forecasting**
- 💰 **Cash flow optimization**
- 🔗 **Integration insights** (Shopify, Xero, QuickBooks)
- 📉 **KPI trend analysis**

What would you like to explore today?`,
};

function getResponse(query) {
  const q = query.toLowerCase();
  if (q.includes('forecast') || q.includes('predict') || q.includes('next month') || q.includes('future') || q.includes('revenue') || q.includes('profit') || q.includes('margin')) return RESPONSES.forecast;
  if (q.includes('shopify') || q.includes('shop') || q.includes('store') || q.includes('orders')) return RESPONSES.shopify;
  if (q.includes('expense') || q.includes('cost') || q.includes('spend') || q.includes('payroll')) return RESPONSES.expenses;
  if (q.includes('cash') || q.includes('flow') || q.includes('balance') || q.includes('runway')) return RESPONSES.cashflow;
  return RESPONSES.default;
}

/** Streams text word-by-word with variable delays */
function streamTokens(socket, requestId, text, request) {
  return new Promise((resolve) => {
    const words = text.split(/(\s+)/);
    let index = 0;

    function sendNext() {
      if (request.cancelled || index >= words.length) {
        if (request.cancelled) {
          socket.emit('stream_cancelled', { requestId });
        } else {
          socket.emit('stream_end', { requestId });
        }
        resolve();
        return;
      }
      const chunk = words[index++];
      socket.emit('stream_chunk', { requestId, chunk });
      const delay = chunk.trim().length === 0 ? 8 : Math.random() * 30 + 20;
      const t = setTimeout(sendNext, delay);
      request.timeouts.push(t);
    }

    sendNext();
  });
}

// ── Socket.io Setup ────────────────────────────────────────────────────────
function setupSocketServer(io) {
  const activeRequests = new Map();

  io.on('connection', (socket) => {
    console.log(`[Socket.io] Client connected: ${socket.id}`);

    socket.on('send_query', async ({ requestId, query }) => {
      console.log(`[Socket.io] Query from ${socket.id}: "${query}"`);
      const request = { cancelled: false, timeouts: [] };
      activeRequests.set(requestId, request);

      await new Promise((r) => setTimeout(r, 400)); // thinking delay
      if (request.cancelled) {
        socket.emit('stream_cancelled', { requestId });
        activeRequests.delete(requestId);
        return;
      }

      socket.emit('stream_start', { requestId });
      await streamTokens(socket, requestId, getResponse(query), request);
      activeRequests.delete(requestId);
    });

    socket.on('cancel_request', ({ requestId }) => {
      const req = activeRequests.get(requestId);
      if (req) {
        req.cancelled = true;
        req.timeouts.forEach(clearTimeout);
        req.timeouts = [];
        console.log(`[Socket.io] Cancelled: ${requestId}`);
      }
    });

    socket.on('disconnect', () => {
      console.log(`[Socket.io] Client disconnected: ${socket.id}`);
    });
  });
}

// ── Next.js + HTTP Server ──────────────────────────────────────────────────
const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const httpServer = createServer((req, res) => {
    handle(req, res, parse(req.url, true));
  });

  const io = new Server(httpServer, {
    cors: { origin: '*', methods: ['GET', 'POST'] },
  });

  setupSocketServer(io);

  httpServer.listen(port, () => {
    console.log(`\n🚀 Dettore is running at http://${hostname}:${port}`);
    console.log(`   Socket.io WebSocket server active`);
    console.log(`   Environment: ${dev ? 'development' : 'production'}\n`);
  });
});
