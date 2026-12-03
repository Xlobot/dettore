// server.js — Production-hardened HTTP + Socket.io server wrapping Next.js
if (typeof global !== 'undefined' && global.localStorage) {
  try {
    delete global.localStorage;
  } catch {
    global.localStorage = undefined;
  }
}

const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');
const { Server } = require('socket.io');
const { setupSocketServer } = require('./src/lib/socket-core');

const dev = process.env.NODE_ENV !== 'production';
const hostname = process.env.HOST || (dev ? 'localhost' : '0.0.0.0');
const port = parseInt(process.env.PORT || '3000', 10);

function getAllowedOrigins() {
  if (process.env.ALLOWED_ORIGINS) {
    return process.env.ALLOWED_ORIGINS.split(',')
      .map((origin) => origin.trim())
      .filter(Boolean);
  }
  const defaults = [`http://localhost:${port}`, `http://127.0.0.1:${port}`];
  if (process.env.NEXT_PUBLIC_APP_URL) {
    defaults.push(process.env.NEXT_PUBLIC_APP_URL.trim());
  }
  return defaults;
}

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'X-DNS-Prefetch-Control': 'off',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Content-Security-Policy': [
    "default-src 'self'",
    dev
      ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'"
      : "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: https:",
    "connect-src 'self' ws: wss:",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; '),
};

function applySecurityHeaders(res) {
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    if (!res.hasHeader(key)) {
      res.setHeader(key, value);
    }
  }
  if (!dev && !res.hasHeader('Strict-Transport-Security')) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
}

async function attachRedisAdapter(io) {
  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) return null;

  const { createClient } = require('redis');
  const { createAdapter } = require('@socket.io/redis-adapter');

  const pubClient = createClient({ url: redisUrl });
  const subClient = pubClient.duplicate();

  pubClient.on('error', (err) => console.error('[Redis pubClient error]', err.message));
  subClient.on('error', (err) => console.error('[Redis subClient error]', err.message));

  await Promise.all([pubClient.connect(), subClient.connect()]);
  io.adapter(createAdapter(pubClient, subClient));
  console.log('   Socket.io Redis adapter connected for horizontal scaling');

  return async () => {
    await Promise.allSettled([pubClient.quit(), subClient.quit()]);
  };
}

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(async () => {
  let isShuttingDown = false;
  let redisEnabled = false;

  const httpServer = createServer((req, res) => {
    applySecurityHeaders(res);
    const parsedUrl = parse(req.url || '/', true);

    if (parsedUrl.pathname === '/healthz') {
      const status = isShuttingDown ? 503 : 200;
      res.writeHead(status, {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      });
      res.end(
        JSON.stringify({
          status: isShuttingDown ? 'shutting_down' : 'ok',
          uptimeSeconds: Math.floor(process.uptime()),
          activeSockets: io.engine.clientsCount,
          redisAdapter: redisEnabled,
        })
      );
      return;
    }

    handle(req, res, parsedUrl);
  });

  // Protect against slowloris / stalled requests
  httpServer.requestTimeout = 30_000;
  httpServer.headersTimeout = 15_000;
  httpServer.keepAliveTimeout = 65_000;

  const allowedOrigins = getAllowedOrigins();
  const io = new Server(httpServer, {
    maxHttpBufferSize: 16 * 1024, // 16 KB max WebSocket frame payload
    pingTimeout: 20_000,
    pingInterval: 25_000,
    connectionStateRecovery: {
      maxDisconnectionDuration: 2 * 60 * 1000,
    },
    cors: {
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
        } else {
          callback(new Error('Origin not allowed by CORS'));
        }
      },
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  let closeRedis = null;
  try {
    closeRedis = await attachRedisAdapter(io);
    redisEnabled = Boolean(closeRedis);
  } catch (err) {
    console.error('[Startup] Failed to connect Redis adapter:', err.message);
    process.exit(1);
  }

  setupSocketServer(io);

  httpServer.listen(port, hostname, () => {
    console.log(`\n🚀 Dettore is running at http://${hostname}:${port}`);
    console.log('   Socket.io WebSocket server active');
    console.log(`   Allowed origins: ${allowedOrigins.join(', ')}`);
    console.log(`   Environment: ${dev ? 'development' : 'production'}\n`);
  });

  const shutdown = async (signal) => {
    if (isShuttingDown) return;
    isShuttingDown = true;
    console.log(`\n[Shutdown] Received ${signal}, draining connections...`);

    const forceTimer = setTimeout(() => {
      console.error('[Shutdown] Forced exit after timeout');
      process.exit(1);
    }, 10_000);
    forceTimer.unref();

    io.close();
    if (closeRedis) {
      await closeRedis();
    }
    httpServer.close((err) => {
      clearTimeout(forceTimer);
      if (err) {
        console.error('[Shutdown] Error closing HTTP server:', err);
        process.exit(1);
      }
      console.log('[Shutdown] Clean exit');
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
});
