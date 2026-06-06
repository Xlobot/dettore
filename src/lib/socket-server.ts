// socket-server.ts — WebSocket server with streaming AI responses and cancellation
import { Server, Socket } from 'socket.io';
import { chatbotResponses } from './mockData';

interface ActiveRequest {
  cancelled: boolean;
  timeouts: NodeJS.Timeout[];
}

const activeRequests = new Map<string, ActiveRequest>();

function getResponse(query: string): string {
  const q = query.toLowerCase();

  if (q.includes('forecast') || q.includes('predict') || q.includes('next month') || q.includes('future')) {
    return chatbotResponses.forecast;
  }
  if (q.includes('shopify') || q.includes('shop') || q.includes('store') || q.includes('orders')) {
    return chatbotResponses.shopify;
  }
  if (q.includes('expense') || q.includes('cost') || q.includes('spend') || q.includes('payroll')) {
    return chatbotResponses.expenses;
  }
  if (q.includes('cash') || q.includes('flow') || q.includes('balance') || q.includes('runway')) {
    return chatbotResponses.cashflow;
  }
  if (q.includes('revenue') || q.includes('profit') || q.includes('margin') || q.includes('kpi')) {
    return chatbotResponses.forecast;
  }
  return chatbotResponses.default;
}

function streamTokens(
  socket: Socket,
  requestId: string,
  text: string,
  request: ActiveRequest
): Promise<void> {
  return new Promise((resolve) => {
    // Split by word boundaries to create realistic streaming chunks
    const words = text.split(/(\s+)/);
    let index = 0;

    const sendNext = () => {
      if (request.cancelled || index >= words.length) {
        if (request.cancelled) {
          socket.emit('stream_cancelled', { requestId });
        } else {
          socket.emit('stream_end', { requestId });
        }
        resolve();
        return;
      }

      const chunk = words[index];
      index++;
      socket.emit('stream_chunk', { requestId, chunk });

      // Variable delay: faster for spaces, slower for words
      const delay = chunk.trim().length === 0 ? 8 : Math.random() * 30 + 20;
      const timeout = setTimeout(sendNext, delay);
      request.timeouts.push(timeout);
    };

    sendNext();
  });
}

export function setupSocketServer(io: Server): void {
  io.on('connection', (socket: Socket) => {
    console.log(`[Socket.io] Client connected: ${socket.id}`);

    socket.on('send_query', async ({ requestId, query }: { requestId: string; query: string }) => {
      console.log(`[Socket.io] Query from ${socket.id}: ${query}`);

      const request: ActiveRequest = { cancelled: false, timeouts: [] };
      activeRequests.set(requestId, request);

      // Small thinking delay
      await new Promise((r) => setTimeout(r, 400));

      if (request.cancelled) {
        socket.emit('stream_cancelled', { requestId });
        activeRequests.delete(requestId);
        return;
      }

      socket.emit('stream_start', { requestId });
      const response = getResponse(query);
      await streamTokens(socket, requestId, response, request);

      activeRequests.delete(requestId);
    });

    socket.on('cancel_request', ({ requestId }: { requestId: string }) => {
      const request = activeRequests.get(requestId);
      if (request) {
        request.cancelled = true;
        request.timeouts.forEach(clearTimeout);
        request.timeouts = [];
        console.log(`[Socket.io] Request ${requestId} cancelled`);
      }
    });

    socket.on('disconnect', () => {
      console.log(`[Socket.io] Client disconnected: ${socket.id}`);
      // Cancel any active requests for this client
      activeRequests.forEach((req, id) => {
        req.cancelled = true;
        req.timeouts.forEach(clearTimeout);
        activeRequests.delete(id);
      });
    });
  });
}
