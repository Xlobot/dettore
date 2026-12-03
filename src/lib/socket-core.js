// src/lib/socket-core.js — Shared Socket.io request lifecycle, validation, and rate limiting
const MAX_QUERY_LENGTH = 1000;
const MAX_REQUEST_ID_LENGTH = 128;
const MAX_CONCURRENT_REQUESTS_PER_SOCKET = 3;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 20;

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

function sanitizeForLog(value, maxLen = 120) {
  return String(value).replace(/[\r\n\x00-\x1f\x7f]/g, ' ').slice(0, maxLen);
}

function getResponse(query) {
  const q = query.toLowerCase();
  if (
    q.includes('forecast') ||
    q.includes('predict') ||
    q.includes('next month') ||
    q.includes('future') ||
    q.includes('revenue') ||
    q.includes('profit') ||
    q.includes('margin') ||
    q.includes('kpi')
  ) {
    return RESPONSES.forecast;
  }
  if (q.includes('shopify') || q.includes('shop') || q.includes('store') || q.includes('orders')) {
    return RESPONSES.shopify;
  }
  if (q.includes('expense') || q.includes('cost') || q.includes('spend') || q.includes('payroll')) {
    return RESPONSES.expenses;
  }
  if (q.includes('cash') || q.includes('flow') || q.includes('balance') || q.includes('runway')) {
    return RESPONSES.cashflow;
  }
  return RESPONSES.default;
}

function clearRequestTimers(request) {
  request.timeouts.forEach(clearTimeout);
  request.timeouts = [];
}

function streamTokens(socket, requestId, text, request) {
  return new Promise((resolve) => {
    const words = text.split(/(\s+)/);
    let index = 0;
    let settled = false;

    const finish = () => {
      if (settled) return;
      settled = true;
      request.onCancel = null;
      if (socket.connected !== false) {
        if (request.cancelled) {
          socket.emit('stream_cancelled', { requestId });
        } else {
          socket.emit('stream_end', { requestId });
        }
      }
      resolve();
    };

    request.onCancel = finish;

    function sendNext() {
      if (request.cancelled || socket.connected === false || index >= words.length) {
        finish();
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

function setupSocketServer(io, options = {}) {
  const rateLimitMax = options.rateLimitMax ?? RATE_LIMIT_MAX_REQUESTS;
  const rateLimitWindowMs = options.rateLimitWindowMs ?? RATE_LIMIT_WINDOW_MS;
  const maxConcurrent = options.maxConcurrent ?? MAX_CONCURRENT_REQUESTS_PER_SOCKET;
  const thinkingDelayMs = options.thinkingDelayMs ?? 400;

  io.on('connection', (socket) => {
    const activeRequests = new Map();
    const requestTimestamps = [];
    console.log(`[Socket.io] Client connected: ${socket.id}`);

    const cancelRequestEntry = (requestId, suppressEmit = false) => {
      const req = activeRequests.get(requestId);
      if (!req) return;
      req.cancelled = true;
      req.suppressEmit = suppressEmit;
      clearRequestTimers(req);
      activeRequests.delete(requestId);
      if (req.resolveThinking) {
        req.resolveThinking();
        req.resolveThinking = null;
      }
      if (!suppressEmit && req.onCancel) {
        req.onCancel();
      } else if (suppressEmit && req.onCancel) {
        // Resolve the stream promise silently when superseded or disconnected
        req.onCancel = null;
      }
    };

    socket.on('send_query', async (payload) => {
      if (!payload || typeof payload.requestId !== 'string' || typeof payload.query !== 'string') {
        return;
      }

      const requestId = payload.requestId.trim();
      const query = payload.query.trim();
      if (!requestId || requestId.length > MAX_REQUEST_ID_LENGTH) {
        socket.emit('stream_error', {
          requestId: payload.requestId || 'unknown',
          code: 'INVALID_REQUEST_ID',
          message: 'Invalid requestId.',
        });
        return;
      }

      if (!query || query.length > MAX_QUERY_LENGTH) {
        socket.emit('stream_error', {
          requestId,
          code: 'INVALID_QUERY',
          message: `Query must be between 1 and ${MAX_QUERY_LENGTH} characters.`,
        });
        return;
      }

      // Sliding-window per-socket rate limiting
      const now = Date.now();
      while (requestTimestamps.length > 0 && now - requestTimestamps[0] >= rateLimitWindowMs) {
        requestTimestamps.shift();
      }
      if (requestTimestamps.length >= rateLimitMax) {
        socket.emit('stream_error', {
          requestId,
          code: 'RATE_LIMITED',
          message: 'Too many requests. Please wait a moment before sending another query.',
        });
        return;
      }

      if (activeRequests.has(requestId)) {
        cancelRequestEntry(requestId, true);
      }

      if (activeRequests.size >= maxConcurrent) {
        socket.emit('stream_error', {
          requestId,
          code: 'CONCURRENCY_LIMIT',
          message: 'Too many concurrent requests on this connection.',
        });
        return;
      }

      requestTimestamps.push(now);
      console.log(`[Socket.io] Query from ${socket.id}: "${sanitizeForLog(query)}"`);

      const request = {
        cancelled: false,
        suppressEmit: false,
        timeouts: [],
        resolveThinking: null,
        onCancel: null,
      };
      activeRequests.set(requestId, request);

      await new Promise((resolve) => {
        request.resolveThinking = resolve;
        const t = setTimeout(() => {
          request.resolveThinking = null;
          resolve();
        }, thinkingDelayMs);
        request.timeouts.push(t);
      });

      const isCurrent = activeRequests.get(requestId) === request;
      if (request.cancelled) {
        if (isCurrent) {
          activeRequests.delete(requestId);
        }
        if (!request.suppressEmit && socket.connected !== false) {
          socket.emit('stream_cancelled', { requestId });
        }
        return;
      }

      if (socket.connected === false) {
        if (isCurrent) activeRequests.delete(requestId);
        return;
      }

      socket.emit('stream_start', { requestId });
      await streamTokens(socket, requestId, getResponse(query), request);
      if (activeRequests.get(requestId) === request) {
        activeRequests.delete(requestId);
      }
    });

    socket.on('cancel_request', (payload) => {
      if (!payload || typeof payload.requestId !== 'string') return;
      if (activeRequests.has(payload.requestId)) {
        cancelRequestEntry(payload.requestId, false);
        console.log(`[Socket.io] Cancelled: ${sanitizeForLog(payload.requestId)}`);
      }
    });

    socket.on('disconnect', () => {
      console.log(`[Socket.io] Client disconnected: ${socket.id}`);
      Array.from(activeRequests.keys()).forEach((id) => cancelRequestEntry(id, true));
    });
  });
}

module.exports = {
  RESPONSES,
  MAX_QUERY_LENGTH,
  MAX_REQUEST_ID_LENGTH,
  MAX_CONCURRENT_REQUESTS_PER_SOCKET,
  RATE_LIMIT_WINDOW_MS,
  RATE_LIMIT_MAX_REQUESTS,
  sanitizeForLog,
  getResponse,
  setupSocketServer,
};
