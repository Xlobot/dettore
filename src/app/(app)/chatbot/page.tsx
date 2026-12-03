// src/app/(app)/chatbot/page.tsx — AI Financial Chatbot (unified Ink & Amber UI)
'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { io, Socket } from 'socket.io-client';
import {
  Send, StopCircle, Bot, User, MessageSquare,
  RotateCcw, Copy, Check,
} from 'lucide-react';
import clsx from 'clsx';

type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  streaming?: boolean;
  cancelled?: boolean;
  timestamp: Date;
};

const QUICK_PROMPTS = [
  "Show me next month's forecast",
  'Break down my expenses',
  'How is Shopify performing?',
  "What's my cash flow status?",
  'Analyze profit margins',
  'When do I need to fundraise?',
];

function MessageBubble({ msg, onCopy }: { msg: Message; onCopy: (text: string) => void }) {
  const [copied, setCopied] = useState(false);
  const isUser = msg.role === 'user';

  const handleCopy = () => {
    onCopy(msg.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className={clsx('flex gap-3 group', isUser ? 'flex-row-reverse' : 'flex-row')}
      data-testid={`message-${msg.role}`}
    >
      <div className={clsx(
        'w-8 h-8 rounded-lg flex-shrink-0 flex items-center justify-center border border-[rgba(238,240,245,0.08)]',
        isUser ? 'bg-[#1a1e28] text-[#f59e0b]' : 'bg-[#0b0d14] text-[#a3a9b8]'
      )}>
        {isUser ? <User size={14} strokeWidth={1.5} /> : <Bot size={14} strokeWidth={1.5} />}
      </div>

      <div className={clsx('max-w-[75%] flex flex-col gap-1', isUser ? 'items-end' : 'items-start')}>
        <div className={isUser ? 'chat-bubble-user' : 'chat-bubble-ai'}>
          {isUser ? (
            <p className="text-sm leading-relaxed">{msg.content}</p>
          ) : (
            <div className={clsx('markdown-body', msg.streaming && !msg.cancelled && 'cursor-blink')}>
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {msg.content || ' '}
              </ReactMarkdown>
            </div>
          )}
          {msg.cancelled && (
            <p className="text-[11px] text-[#f59e0b] mt-1.5 flex items-center gap-1">
              <StopCircle size={11} strokeWidth={1.5} /> Response stopped
            </p>
          )}
        </div>

        <div className={clsx(
          'flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-150',
          isUser ? 'flex-row-reverse' : 'flex-row'
        )}>
          <span className="font-mono text-[10px] text-[#7a8296]">
            {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
          {!isUser && !msg.streaming && (
            <button
              type="button"
              onClick={handleCopy}
              className="text-[#7a8296] hover:text-[#eef0f5] transition-colors cursor-pointer"
              title="Copy response"
            >
              {copied ? <Check size={12} className="text-[#4cc38a]" /> : <Copy size={12} />}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ChatbotPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: `## Dettore Ledger Assistant

Ask questions against your connected Shopify, Xero, and QuickBooks ledgers:

- **Revenue and expense analysis**
- **Profit and loss forecasting**
- **Cash flow and runway**
- **Integration status and KPI trends**`,
      streaming: false,
      timestamp: new Date(),
    },
  ]);

  const [input, setInput] = useState('');
  const [connected, setConnected] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [currentRequestId, setCurrentRequestId] = useState<string | null>(null);

  const socketRef = useRef<Socket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const activeMessageIdRef = useRef<string | null>(null);
  const activeRequestIdRef = useRef<string | null>(null);
  const demoIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearDemoInterval = useCallback(() => {
    if (demoIntervalRef.current) {
      clearInterval(demoIntervalRef.current);
      demoIntervalRef.current = null;
    }
  }, []);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  useEffect(() => {
    const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000');
    const socket = io(socketUrl, {
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => {
      setConnected(true);
    });
    socket.on('disconnect', () => {
      setConnected(false);
      if (activeRequestIdRef.current && !demoIntervalRef.current) {
        const msgId = activeMessageIdRef.current;
        if (msgId) {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === msgId
                ? {
                    ...m,
                    content: m.content || 'Connection lost before response completed.',
                    streaming: false,
                    cancelled: true,
                  }
                : m
            )
          );
        }
        setIsStreaming(false);
        setCurrentRequestId(null);
        activeRequestIdRef.current = null;
        activeMessageIdRef.current = null;
      }
    });

    socket.on('stream_start', ({ requestId }: { requestId: string }) => {
      if (requestId !== activeRequestIdRef.current) return;
    });

    socket.on('stream_error', ({ requestId, message }: { requestId: string; message?: string }) => {
      if (requestId !== activeRequestIdRef.current) return;
      const msgId = activeMessageIdRef.current;
      if (msgId) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === msgId
              ? {
                  ...m,
                  content: message || 'Unable to process request right now.',
                  streaming: false,
                  cancelled: true,
                }
              : m
          )
        );
      }
      setIsStreaming(false);
      setCurrentRequestId(null);
      activeRequestIdRef.current = null;
      activeMessageIdRef.current = null;
    });

    socket.on('stream_chunk', ({ requestId, chunk }: { requestId: string; chunk: string }) => {
      if (requestId !== activeRequestIdRef.current) return;
      const msgId = activeMessageIdRef.current;
      if (!msgId) return;
      setMessages((prev) =>
        prev.map((m) => m.id === msgId ? { ...m, content: m.content + chunk } : m)
      );
    });

    socket.on('stream_end', ({ requestId }: { requestId: string }) => {
      if (requestId !== activeRequestIdRef.current) return;
      const msgId = activeMessageIdRef.current;
      if (msgId) {
        setMessages((prev) =>
          prev.map((m) => m.id === msgId ? { ...m, streaming: false } : m)
        );
      }
      setIsStreaming(false);
      setCurrentRequestId(null);
      activeRequestIdRef.current = null;
      activeMessageIdRef.current = null;
    });

    socket.on('stream_cancelled', ({ requestId }: { requestId: string }) => {
      if (requestId !== activeRequestIdRef.current) return;
      const msgId = activeMessageIdRef.current;
      if (msgId) {
        setMessages((prev) =>
          prev.map((m) => m.id === msgId ? { ...m, streaming: false, cancelled: true } : m)
        );
      }
      setIsStreaming(false);
      setCurrentRequestId(null);
      activeRequestIdRef.current = null;
      activeMessageIdRef.current = null;
    });

    socketRef.current = socket;
    return () => {
      clearDemoInterval();
      socket.disconnect();
    };
  }, [clearDemoInterval]);

  const sendMessage = useCallback((text: string) => {
    if (!text.trim() || isStreaming) return;

    clearDemoInterval();
    const userMsgId = `user-${Date.now()}`;
    const aiMsgId = `ai-${Date.now()}`;
    const requestId = `req-${Date.now()}-${Math.random().toString(36).slice(2)}`;

    const userMsg: Message = {
      id: userMsgId,
      role: 'user',
      content: text.trim(),
      timestamp: new Date(),
    };
    const aiMsg: Message = {
      id: aiMsgId,
      role: 'assistant',
      content: '',
      streaming: true,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg, aiMsg]);
    setInput('');
    setIsStreaming(true);
    setCurrentRequestId(requestId);
    activeRequestIdRef.current = requestId;
    activeMessageIdRef.current = aiMsgId;

    if (socketRef.current?.connected) {
      socketRef.current.emit('send_query', { requestId, query: text.trim() });
    } else {
      const demoResponses = [
        "Based on current ledger trends, revenue growth is **11.4% MoM** and projected ARR reaches **$2.81M**.",
        "Net cash flow is **$121,000/month** with **18 months of runway** at the current burn rate of **$98,000/month**.",
        "Shopify synced **$456,280** in gross monthly sales with a **98.2%** fulfillment rate.",
      ];
      const resp = demoResponses[Math.floor(Math.random() * demoResponses.length)];
      let i = 0;
      const words = resp.split(/(\s+)/);
      demoIntervalRef.current = setInterval(() => {
        if (i >= words.length) {
          clearDemoInterval();
          setMessages((prev) => prev.map((m) => m.id === aiMsgId ? { ...m, streaming: false } : m));
          setIsStreaming(false);
          setCurrentRequestId(null);
          activeRequestIdRef.current = null;
          activeMessageIdRef.current = null;
          return;
        }
        const chunk = words[i];
        i++;
        setMessages((prev) =>
          prev.map((m) => m.id === aiMsgId ? { ...m, content: m.content + chunk } : m)
        );
      }, 35);
    }
  }, [clearDemoInterval, isStreaming]);

  const cancelRequest = useCallback(() => {
    clearDemoInterval();
    if (currentRequestId && socketRef.current?.connected) {
      socketRef.current.emit('cancel_request', { requestId: currentRequestId });
      return;
    }
    const msgId = activeMessageIdRef.current;
    if (msgId) {
      setMessages((prev) =>
        prev.map((m) => m.id === msgId ? { ...m, streaming: false, cancelled: true } : m)
      );
    }
    setIsStreaming(false);
    setCurrentRequestId(null);
    activeRequestIdRef.current = null;
    activeMessageIdRef.current = null;
  }, [clearDemoInterval, currentRequestId]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
  };

  const handleReset = () => {
    clearDemoInterval();
    if (currentRequestId && socketRef.current?.connected) {
      socketRef.current.emit('cancel_request', { requestId: currentRequestId });
    }
    setMessages((prev) => [prev[0]]);
    setIsStreaming(false);
    setCurrentRequestId(null);
    activeRequestIdRef.current = null;
    activeMessageIdRef.current = null;
  };

  return (
    <div className="flex flex-col h-[calc(100vh-6rem)] md:h-[calc(100vh-4rem)]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6 flex-shrink-0">
        <div>
          <p className="font-mono text-xs text-[#f59e0b] mb-1">Streaming assistant</p>
          <h1 className="page-title mb-1">Ledger AI</h1>
          <p className="text-[#a3a9b8] text-sm flex items-center gap-2">
            <span className={clsx(
              'w-2 h-2 rounded-full',
              connected ? 'bg-[#4cc38a]' : 'bg-[#e5484d]'
            )} />
            {connected ? 'Socket.io connected · Real-time streaming active' : 'Demo mode · Socket.io offline'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button type="button" onClick={handleReset} className="btn-ghost" id="reset-chat" title="New conversation">
            <RotateCcw size={14} strokeWidth={1.5} />
            New chat
          </button>
        </div>
      </div>

      {/* Quick Prompts */}
      <div className="flex gap-2 flex-wrap mb-4 flex-shrink-0">
        {QUICK_PROMPTS.map((prompt) => (
          <button
            type="button"
            key={prompt}
            onClick={() => sendMessage(prompt)}
            disabled={isStreaming}
            className="px-3 h-8 rounded-lg text-xs bg-[#11141c] border border-[rgba(238,240,245,0.08)] text-[#a3a9b8] hover:text-[#eef0f5] hover:bg-[#1a1e28] transition-colors duration-150 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            id={`quick-prompt-${prompt.slice(0, 15).replace(/\s+/g, '-').toLowerCase()}`}
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto glass-card p-6 space-y-5 mb-4">
        {messages.map((msg) => (
          <MessageBubble key={msg.id} msg={msg} onCopy={handleCopy} />
        ))}
        {isStreaming && (
          <div className="flex items-center gap-2 px-2">
            <span className="w-2 h-2 rounded-full bg-[#f59e0b]" />
            <span className="font-mono text-xs text-[#7a8296]">Streaming ledger response…</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="flex-shrink-0 glass-card p-4">
        <div className="flex gap-3 items-end">
          <div className="flex-1 relative">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about revenue, expenses, forecasts, or integrations"
              rows={1}
              className="input-field resize-none min-h-[44px] max-h-32 leading-relaxed pr-10"
              style={{ height: 'auto' }}
              id="chat-input"
            />
            <MessageSquare size={15} strokeWidth={1.5} className="absolute right-3 top-3.5 text-[#7a8296] pointer-events-none" />
          </div>

          {isStreaming ? (
            <button
              type="button"
              onClick={cancelRequest}
              className="flex-shrink-0 inline-flex items-center gap-2 px-4 h-11 rounded-lg font-medium text-sm bg-[#e5484d]/15 text-[#e5484d] border border-[#e5484d]/30 hover:bg-[#e5484d]/25 transition-colors cursor-pointer"
              id="cancel-request"
            >
              <StopCircle size={15} strokeWidth={1.5} />
              Cancel
            </button>
          ) : (
            <button
              type="button"
              onClick={() => sendMessage(input)}
              disabled={!input.trim() || isStreaming}
              className="flex-shrink-0 btn-primary h-11 disabled:opacity-40 disabled:cursor-not-allowed"
              id="send-message"
            >
              <Send size={15} strokeWidth={1.5} />
              Send
            </button>
          )}
        </div>
        <p className="text-[11px] text-[#7a8296] mt-2 ml-1">
          Press <kbd className="font-mono px-1 py-0.5 rounded bg-[#1a1e28] border border-[rgba(238,240,245,0.08)] text-[10px]">Enter</kbd> to send ·{' '}
          <kbd className="font-mono px-1 py-0.5 rounded bg-[#1a1e28] border border-[rgba(238,240,245,0.08)] text-[10px]">Shift+Enter</kbd> for new line
        </p>
      </div>
    </div>
  );
}
