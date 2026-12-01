import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle, X, Send, Sparkles, LifeBuoy, Bot, RotateCcw } from 'lucide-react';
import { apiFetch } from '../api/client';

const SUGGESTED_PROMPTS = [
  'Which NGO needs my items?',
  'Help me list a donation.',
  'Find donations near me.',
  'Is my food donation suitable?',
  'How can I reduce waste?',
];

export default function FloatingAssistantWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState([]);
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, sending, open]);

  const sendMessage = async (questionText) => {
    const q = (questionText ?? input).trim();
    if (!q || sending) return;
    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    if (!questionText) setInput('');
    setSending(true);

    try {
      const res = await apiFetch('/api/ai/assistant', {
        method: 'POST',
        body: JSON.stringify({ message: q }),
      });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: res.reply,
          quickLinks: res.quickLinks || [],
          needsHumanSupport: Boolean(res.needsHumanSupport),
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          isError: true,
          text:
            err.message ||
            'NEEDNEST AI service is currently unavailable. Please try again shortly or reach our human support desk.',
          quickLinks: [{ label: 'Help & Support', to: '/support' }],
          needsHumanSupport: true,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {open ? (
        <div
          role="dialog"
          aria-label="NEEDNEST AI Assistant"
          className="flex h-[510px] w-[340px] flex-col overflow-hidden rounded-3xl border border-line bg-paper shadow-lift sm:w-[395px] animate-fade-in-up"
        >
          {/* Header */}
          <div className="flex items-center justify-between bg-gradient-to-r from-forest to-darkgreen px-4 py-3.5 text-white">
            <div className="flex items-center gap-2.5">
              <div className="grid h-8 w-8 place-items-center rounded-xl bg-white/15">
                <Sparkles className="h-4 w-4 text-orange" />
              </div>
              <div>
                <p className="text-sm font-semibold leading-tight">NEEDNEST AI Assistant</p>
                <p className="text-[10px] text-mint/85">Live platform data · Automated guide</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => setMessages([])}
                  aria-label="Reset conversation"
                  title="Reset chat"
                  className="rounded-lg p-1.5 text-mint/80 transition hover:bg-white/10 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close chat assistant"
                className="rounded-lg p-1.5 text-mint/80 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Chat Feed */}
          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto bg-cream/65 p-4 text-xs">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col justify-center rounded-2xl border border-line bg-paper p-5 text-center">
                <div className="mx-auto grid h-11 w-11 place-items-center rounded-2xl bg-mint text-forest">
                  <Bot className="h-5 w-5" />
                </div>
                <p className="mt-3 font-serif text-lg font-medium text-darkgreen">
                  How can I help today?
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-ink/70">
                  I check live NEEDNEST listings, verified NGOs, and food safety guidelines—and connect you to human support whenever needed.
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                  {SUGGESTED_PROMPTS.map((qp) => (
                    <button
                      key={qp}
                      type="button"
                      onClick={() => sendMessage(qp)}
                      className="rounded-full border border-line bg-cream px-3 py-1.5 text-[11px] font-medium text-forest transition hover:border-forest hover:bg-mint/40"
                    >
                      {qp}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[88%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 leading-relaxed shadow-sm ${
                      msg.role === 'user'
                        ? 'rounded-br-sm bg-forest text-white'
                        : msg.isError
                        ? 'rounded-bl-sm border border-red-200 bg-red-50 text-red-900'
                        : 'rounded-bl-sm border border-line bg-paper text-ink'
                    }`}
                  >
                    {msg.text}
                  </div>
                  {msg.needsHumanSupport && (
                    <div className="mt-1.5 flex items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-900">
                      <LifeBuoy className="h-3.5 w-3.5 text-amberink" />
                      <span>Human review recommended</span>
                    </div>
                  )}
                  {msg.quickLinks?.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {msg.quickLinks.map((ql) => (
                        <Link
                          key={ql.to}
                          to={ql.to}
                          onClick={() => setOpen(false)}
                          className="rounded-full border border-forest/30 bg-paper px-2.5 py-1 text-[11px] font-semibold text-forest transition hover:bg-mint/45"
                        >
                          {ql.label} →
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}

            {sending && (
              <div className="flex items-start">
                <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-line bg-paper px-3.5 py-2.5 shadow-sm">
                  <span className="h-1.5 w-1.5 rounded-full bg-forest animate-pulse-dot" />
                  <span className="h-1.5 w-1.5 rounded-full bg-forest animate-pulse-dot [animation-delay:150ms]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-forest animate-pulse-dot [animation-delay:300ms]" />
                  <span className="ml-1 text-[11px] text-ink/60">Checking NEEDNEST records...</span>
                </div>
              </div>
            )}
          </div>

          {/* Input Bar */}
          <div className="border-t border-line bg-paper px-3.5 py-3">
            {messages.length > 0 && (
              <div className="mb-2 flex gap-1.5 overflow-x-auto pb-1">
                {SUGGESTED_PROMPTS.map((qp) => (
                  <button
                    key={qp}
                    type="button"
                    onClick={() => sendMessage(qp)}
                    className="shrink-0 rounded-full border border-line bg-cream px-2.5 py-1 text-[10px] font-medium text-forest transition hover:border-forest/40"
                  >
                    {qp}
                  </button>
                ))}
              </div>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="flex items-center gap-2"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about NGOs, food safety, donating..."
                aria-label="Ask NEEDNEST AI"
                className="input-field py-2 text-xs"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                aria-label="Send message"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-forest text-white transition hover:bg-darkgreen disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open NEEDNEST assistant chat"
          className="group flex items-center gap-2.5 rounded-full border border-white/20 bg-forest px-4 py-3 text-xs font-semibold text-white shadow-lift transition-all duration-200 hover:-translate-y-0.5 hover:bg-darkgreen"
        >
          <span className="grid h-6 w-6 place-items-center rounded-full bg-orange text-ink transition-transform group-hover:scale-105">
            <MessageCircle className="h-3.5 w-3.5" />
          </span>
          <span className="hidden sm:inline">Ask NEEDNEST AI</span>
        </button>
      )}
    </div>
  );
}
