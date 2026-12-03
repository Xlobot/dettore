// src/lib/socket-server.ts — Typed wrapper around shared Socket.io core handler
import type { Server } from 'socket.io';
import * as socketCore from './socket-core';

export interface SocketServerOptions {
  rateLimitMax?: number;
  rateLimitWindowMs?: number;
  maxConcurrent?: number;
  thinkingDelayMs?: number;
}

export const {
  MAX_QUERY_LENGTH,
  MAX_REQUEST_ID_LENGTH,
  MAX_CONCURRENT_REQUESTS_PER_SOCKET,
  RATE_LIMIT_WINDOW_MS,
  RATE_LIMIT_MAX_REQUESTS,
  getResponse,
  sanitizeForLog,
} = socketCore;

export function setupSocketServer(io: Server, options?: SocketServerOptions): void {
  socketCore.setupSocketServer(io, options);
}
