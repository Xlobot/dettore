// src/app/chatbot/page.tsx — AI Financial Chatbot with Socket.io streaming
'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { io, Socket } from 'socket.io-client';
import {
  Send, StopCircle, Bot, User, Sparkles, MessageSquare,
  Zap, RotateCcw, Copy, Check,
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
  "Break down my expenses",
  "How is Shopify performing?",
  "What's my cash flow status?",
  "Analyze profit margins",
  "When do I need to fundraise?",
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
      className={clsx(
        'flex gap-3 group animate-slide-up',
        isUser ? 'flex-row-reverse' : 'flex-row'
      )}
      data-testid={`message-${msg.role}`}
    >
      {/* Avatar */}
      <div className={clsx(
        'w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center',
        isUser
          ? 'bg-gradient-to-br from-brand-violet to-brand-cyan'
          : 'bg-gradient-to-br from-brand-cyan/20 to-brand-emerald/20 border border-brand-cyan/30'
      )}>
        {isUser ? <User size={14} className="text-white" /> : <Bot size={14} className="text-brand-cyan" />}
      </div>

      {/* Bubble */}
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
            <p className="text-[10px] text-brand-orange mt-1.5 flex items-center gap-1">
              <StopCircle size={10} /> Response cancelled
            </p>
          )}
        </div>

        {/* Actions */}
        <div className={clsx(
          'flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200',
          isUser ? 'flex-row-reverse' : 'flex-row'
        )}>
          <span className="text-[10px] text-text-muted">
            {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
          {!isUser && !msg.streaming && (
            <button
              onClick={handleCopy}
              className="text-text-muted hover:text-brand-cyan transition-colors"
              title="Copy response"
            >
              {copied ? <Check size={12} className="text-brand-emerald" /> : <Copy size={12} />}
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
      content: `## Welcome to Dettore AI 👋

I'm your intelligent **financial assistant**, powered by real-time data from your connected platforms.

I can help you with:
- 📊 **Revenue & expense analysis**
- 📈 **Profit & Loss forecasting**
- 💰 **Cash flow optimization**
- 🔗 **Shopify, Xero & QuickBooks insights**
- 📉 **KPI trend deep-dives**

**Try asking me something below, or pick a quick prompt!**`,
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

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  useEffect(() => {
    const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3001');
    const socket = io(socketUrl, {
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => {
      setConnected(true);
    });
    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('stream_start', ({ requestId }: { requestId: string }) => {
      // Already handled in sendMessage
    });

    socket.on('stream_chunk', ({ requestId, chunk }: { requestId: string; chunk: string }) => {
      const msgId = activeMessageIdRef.current;
      if (!msgId) return;
      setMessages((prev) =>
        prev.map((m) => m.id === msgId ? { ...m, content: m.content + chunk } : m)
      );
    });

    socket.on('stream_end', ({ requestId }: { requestId: string }) => {
      const msgId = activeMessageIdRef.current;
      if (msgId) {
        setMessages((prev) =>
          prev.map((m) => m.id === msgId ? { ...m, streaming: false } : m)
        );
      }
      setIsStreaming(false);
      setCurrentRequestId(null);
      activeMessageIdRef.current = null;
    });

    socket.on('stream_cancelled', ({ requestId }: { requestId: string }) => {
      const msgId = activeMessageIdRef.current;
      if (msgId) {
        setMessages((prev) =>
          prev.map((m) => m.id === msgId ? { ...m, streaming: false, cancelled: true } : m)
        );
      }
      setIsStreaming(false);
      setCurrentRequestId(null);
      activeMessageIdRef.current = null;
    });

    socketRef.current = socket;
    return () => {
      socket.disconnect();
    };
  }, []);

  const sendMessage = useCallback((text: string) => {
    if (!text.trim() || isStreaming) return;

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
    activeMessageIdRef.current = aiMsgId;

    if (socketRef.current?.connected) {
      socketRef.current.emit('send_query', { requestId, query: text.trim() });
    } else {
      // Demo fallback if socket is not connected
      const demoResponses = [
        "I'm analyzing your financial data... Based on the current trends, your revenue growth rate is **11.4% MoM** and you're projected to hit **$2.8M ARR** by end of year.",
        "Your cash flow is healthy at **$121K/month**. You have **18 months of runway** at the current burn rate of **$98K/month**.",
        "Shopify is your top revenue source with **$456K** in sales this month. Your fulfillment rate is **98.2%** — excellent!",
      ];
      const resp = demoResponses[Math.floor(Math.random() * demoResponses.length)];
      let i = 0;
      const words = resp.split(/(\s+)/);
      const interval = setInterval(() => {
        if (i >= words.length) {
          clearInterval(interval);
          setMessages((prev) => prev.map((m) => m.id === aiMsgId ? { ...m, streaming: false } : m));
          setIsStreaming(false);
          activeMessageIdRef.current = null;
          return;
        }
        setMessages((prev) =>
          prev.map((m) => m.id === aiMsgId ? { ...m, content: m.content + words[i] } : m)
        );
        i++;
      }, 35);
    }
  }, [isStreaming]);

  const cancelRequest = useCallback(() => {
    if (currentRequestId && socketRef.current) {
      socketRef.current.emit('cancel_request', { requestId: currentRequestId });
    } else {
      // Fallback: just stop streaming locally
      const msgId = activeMessageIdRef.current;
      if (msgId) {
        setMessages((prev) =>
          prev.map((m) => m.id === msgId ? { ...m, streaming: false, cancelled: true } : m)
        );
      }
      setIsStreaming(false);
      setCurrentRequestId(null);
      activeMessageIdRef.current = null;
    }
  }, [currentRequestId]);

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
    setMessages((prev) => [prev[0]]);
    setIsStreaming(false);
    setCurrentRequestId(null);
    activeMessageIdRef.current = null;
  };

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-6 flex-shrink-0">
        <div>
          <h1 className="page-title mb-1">AI Financial Assistant</h1>
          <p className="text-text-secondary text-sm flex items-center gap-2">
            <span className={clsx(
              'w-2 h-2 rounded-full',
              connected ? 'bg-brand-emerald animate-pulse-slow' : 'bg-brand-rose'
            )} />
            {connected ? 'Socket.io connected · Real-time streaming active' : 'Demo mode · Socket.io offline'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={handleReset} className="btn-ghost" id="reset-chat" title="New conversation">
            <RotateCcw size={14} />
            New Chat
          </button>
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-brand-cyan/5 border border-brand-cyan/20">
            <Sparkles size={14} className="text-brand-cyan" />
            <span className="text-xs text-brand-cyan font-medium">GPT-4 Finance</span>
          </div>
        </div>
      </div>

      {/* Quick Prompts */}
      <div className="flex gap-2 flex-wrap mb-4 flex-shrink-0">
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            onClick={() => sendMessage(prompt)}
            disabled={isStreaming}
            className="px-3 py-1.5 rounded-full text-xs font-medium bg-surface-card border border-surface-border text-text-secondary hover:text-brand-cyan hover:border-brand-cyan/30 hover:bg-brand-cyan/5 transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed"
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
          <div className="flex items-center gap-2 px-4 animate-fade-in">
            <div className="flex gap-1">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="w-1.5 h-1.5 rounded-full bg-brand-cyan"
                  style={{ animation: `pulse 1.2s ease-in-out ${i * 0.2}s infinite` }}
                />
              ))}
            </div>
            <span className="text-xs text-text-muted">Dettore AI is thinking…</span>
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
              placeholder="Ask about revenue, expenses, forecasts, or any financial metric…"
              rows={1}
              className="input-field resize-none min-h-[44px] max-h-32 leading-relaxed pr-10"
              style={{ height: 'auto' }}
              id="chat-input"
            />
            <MessageSquare size={15} className="absolute right-3 top-3.5 text-text-muted pointer-events-none" />
          </div>

          {isStreaming ? (
            <button
              onClick={cancelRequest}
              className="flex-shrink-0 flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm bg-brand-rose/15 text-brand-rose border border-brand-rose/30 hover:bg-brand-rose/25 transition-all duration-200"
              id="cancel-request"
            >
              <StopCircle size={15} />
              Cancel
            </button>
          ) : (
            <button
              onClick={() => sendMessage(input)}
              disabled={!input.trim() || isStreaming}
              className="flex-shrink-0 btn-primary disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:shadow-none"
              id="send-message"
            >
              <Send size={15} />
              Send
            </button>
          )}
        </div>
        <p className="text-[10px] text-text-muted mt-2 ml-1">
          Press <kbd className="px-1 py-0.5 rounded bg-surface-hover border border-surface-border text-[9px]">Enter</kbd> to send ·{' '}
          <kbd className="px-1 py-0.5 rounded bg-surface-hover border border-surface-border text-[9px]">Shift+Enter</kbd> for new line
        </p>
      </div>
    </div>
  );
}
