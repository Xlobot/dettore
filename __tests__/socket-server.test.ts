// __tests__/socket-server.test.ts — Regression, security, and scaling tests for Socket.io server
import { describe, it, expect, jest, beforeEach, afterEach } from '@jest/globals';
import { EventEmitter } from 'events';
import type { Server } from 'socket.io';
import { setupSocketServer, sanitizeForLog, MAX_QUERY_LENGTH } from '../src/lib/socket-server';

class MockSocket extends EventEmitter {
  id: string;
  connected = true;
  emitted: Array<{ event: string; payload: unknown }> = [];

  constructor(id: string) {
    super();
    this.id = id;
  }

  triggerClient(event: string, payload?: unknown): void {
    super.emit(event, payload);
  }

  emit(event: string | symbol, ...args: unknown[]): boolean {
    if (typeof event === 'string') {
      this.emitted.push({ event, payload: args[0] });
    }
    return super.emit(event, ...args);
  }
}

class MockIo extends EventEmitter {}

describe('setupSocketServer', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('does not cancel another client stream when one client disconnects', async () => {
    const io = new MockIo();
    setupSocketServer(io as unknown as Server);

    const socketA = new MockSocket('client-a');
    const socketB = new MockSocket('client-b');
    io.emit('connection', socketA);
    io.emit('connection', socketB);

    socketA.triggerClient('send_query', { requestId: 'req-a', query: 'cash flow' });
    socketB.triggerClient('send_query', { requestId: 'req-b', query: 'shopify' });

    // Disconnect A while both requests are in thinking delay
    socketA.connected = false;
    socketA.triggerClient('disconnect');

    await jest.advanceTimersByTimeAsync(500);

    expect(socketB.emitted.some((e) => e.event === 'stream_start')).toBe(true);
    expect(socketB.emitted.some((e) => e.event === 'stream_cancelled')).toBe(false);

    await jest.runAllTimersAsync();
    expect(socketB.emitted.some((e) => e.event === 'stream_end')).toBe(true);
  });

  it('emits stream_cancelled when cancel_request is sent during streaming', async () => {
    const io = new MockIo();
    setupSocketServer(io as unknown as Server);

    const socket = new MockSocket('client-c');
    io.emit('connection', socket);

    socket.triggerClient('send_query', { requestId: 'req-c', query: 'forecast' });
    await jest.advanceTimersByTimeAsync(450);

    socket.triggerClient('cancel_request', { requestId: 'req-c' });
    await jest.runAllTimersAsync();

    expect(socket.emitted.some((e) => e.event === 'stream_cancelled')).toBe(true);
    expect(socket.emitted.some((e) => e.event === 'stream_end')).toBe(false);
  });

  it('handles duplicate requestId during thinking delay without cancelling the newer request', async () => {
    const io = new MockIo();
    setupSocketServer(io as unknown as Server);

    const socket = new MockSocket('client-dup');
    io.emit('connection', socket);

    socket.triggerClient('send_query', { requestId: 'req-dup', query: 'cash flow' });
    socket.triggerClient('send_query', { requestId: 'req-dup', query: 'shopify' });

    await jest.runAllTimersAsync();

    expect(socket.emitted.some((e) => e.event === 'stream_cancelled')).toBe(false);
    expect(socket.emitted.some((e) => e.event === 'stream_end')).toBe(true);
  });

  it('rejects empty or oversized queries with INVALID_QUERY', async () => {
    const io = new MockIo();
    setupSocketServer(io as unknown as Server);

    const socket = new MockSocket('client-val');
    io.emit('connection', socket);

    socket.triggerClient('send_query', { requestId: 'req-empty', query: '   ' });
    socket.triggerClient('send_query', {
      requestId: 'req-long',
      query: 'a'.repeat(MAX_QUERY_LENGTH + 1),
    });

    await jest.runAllTimersAsync();

    const errors = socket.emitted.filter((e) => e.event === 'stream_error');
    expect(errors).toHaveLength(2);
    expect((errors[0].payload as { code: string }).code).toBe('INVALID_QUERY');
    expect((errors[1].payload as { code: string }).code).toBe('INVALID_QUERY');
  });

  it('enforces per-socket rate limiting', async () => {
    const io = new MockIo();
    setupSocketServer(io as unknown as Server, {
      rateLimitMax: 2,
      rateLimitWindowMs: 60_000,
      maxConcurrent: 5,
    });

    const socket = new MockSocket('client-rl');
    io.emit('connection', socket);

    socket.triggerClient('send_query', { requestId: 'r1', query: 'cash flow' });
    socket.triggerClient('send_query', { requestId: 'r2', query: 'shopify' });
    socket.triggerClient('send_query', { requestId: 'r3', query: 'expenses' });

    await jest.runAllTimersAsync();

    const rateErrors = socket.emitted.filter(
      (e) => e.event === 'stream_error' && (e.payload as { code: string }).code === 'RATE_LIMITED'
    );
    expect(rateErrors).toHaveLength(1);
  });

  it('ignores malformed payloads safely', async () => {
    const io = new MockIo();
    setupSocketServer(io as unknown as Server);

    const socket = new MockSocket('client-d');
    io.emit('connection', socket);

    expect(() => {
      socket.triggerClient('send_query', null);
      socket.triggerClient('send_query', { requestId: 123, query: null });
      socket.triggerClient('cancel_request', undefined);
    }).not.toThrow();

    await jest.runAllTimersAsync();
    expect(socket.emitted).toHaveLength(0);
  });

  it('sanitizes control characters and newlines from logged strings', () => {
    expect(sanitizeForLog('hello\r\nFAKE LOG\x00')).toBe('hello  FAKE LOG ');
  });
});
