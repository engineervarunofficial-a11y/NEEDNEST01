import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Send, Target, Building2, ShieldCheck, LifeBuoy, Bot } from 'lucide-react';
import { apiFetch } from '../api/client';
import { StatusBadge } from '../components/UIState';

const SUGGESTED_PROMPTS = [
  'Which NGO needs my items?',
  'Help me list a donation.',
  'Find donations near me.',
  'Is my food donation suitable?',
  'How can I reduce waste?',
];

export default function AssistantPage() {
  const [providerInfo, setProviderInfo] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [chatBusy, setChatBusy] = useState(false);
  const chatScrollRef = useRef(null);

  // Smart Matching interactive tool
  const [matchCategory, setMatchCategory] = useState('');
  const [matchCity, setMatchCity] = useState('');
  const [matchQty, setMatchQty] = useState('');
  const [matchUrgency, setMatchUrgency] = useState('normal');
  const [matches, setMatches] = useState([]);
  const [matchSummary, setMatchSummary] = useState('');
  const [matchingBusy, setMatchingBusy] = useState(false);
  const [matchError, setMatchError] = useState('');

  useEffect(() => {
    apiFetch('/api/ai/status')
      .then((res) => setProviderInfo(res.provider))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages, chatBusy]);

  const sendChat = async (promptText) => {
    const q = (promptText ?? input).trim();
    if (!q || chatBusy) return;
    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    if (!promptText) setInput('');
    setChatBusy(true);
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
            'NEEDNEST AI service is currently unavailable. Please try again later or visit Help & Support.',
          quickLinks: [{ label: 'Help & Support', to: '/support' }],
          needsHumanSupport: true,
        },
      ]);
    } finally {
      setChatBusy(false);
    }
  };

  const runSmartMatch = async (e) => {
    e.preventDefault();
    setMatchingBusy(true);
    setMatchError('');
    try {
      const res = await apiFetch('/api/ai/match', {
        method: 'POST',
        body: JSON.stringify({
          category: matchCategory,
          city: matchCity,
          neededQuantity: matchQty ? Number(matchQty) : null,
          urgency: matchUrgency,
        }),
      });
      setMatches(res.matches || []);
      setMatchSummary(res.summary || '');
    } catch (err) {
      setMatchError(err.message || 'Smart Matching Agent is currently unavailable.');
    } finally {
      setMatchingBusy(false);
    }
  };

  return (
    <div className="bg-cream/35">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 rounded-3xl border border-line bg-paper p-6 shadow-card sm:flex-row sm:items-end sm:p-8">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[2px] text-amberink">
              Agentic AI Workspace
            </p>
            <h1 className="mt-2 font-serif text-3xl font-medium text-darkgreen sm:text-4xl">
              NEEDNEST AI Assistant &amp; Smart Matcher
            </h1>
            <p className="mt-1 text-xs text-ink/70">
              Grounded in live platform database records. Never fabricates listings, NGOs, or pickup bookings.
            </p>
          </div>
          {providerInfo && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-cream px-3.5 py-1.5 text-[11px] font-semibold text-forest">
              <Sparkles className="h-3.5 w-3.5 text-amberink" />
              {providerInfo.label}
            </span>
          )}
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-2">
          {/* Conversational Assistant */}
          <section className="card-surface flex h-[600px] flex-col overflow-hidden">
            <div className="border-b border-line bg-gradient-to-r from-forest to-darkgreen px-5 py-4 text-white">
              <div className="flex items-center gap-2.5">
                <Sparkles className="h-5 w-5 text-orange" />
                <div>
                  <h2 className="font-serif text-xl font-medium">NEEDNEST Assistant Agent</h2>
                  <p className="text-[11px] text-mint/85">
                    Ask about donations, verified NGOs, food rules, pickups, or waste reduction.
                  </p>
                </div>
              </div>
            </div>

            <div ref={chatScrollRef} className="flex-1 space-y-3 overflow-y-auto bg-cream/60 p-5 text-xs">
              {messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-line bg-paper p-6 text-center">
                  <div className="grid h-12 w-12 place-items-center rounded-2xl bg-mint text-forest">
                    <Bot className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 font-serif text-xl text-darkgreen">
                    Welcome to NEEDNEST AI
                  </h3>
                  <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-ink/70">
                    Pick one of the quick questions below or ask anything about donating items, food safety screening, or finding verified NGOs.
                  </p>
                  <div className="mt-5 flex flex-wrap justify-center gap-2">
                    {SUGGESTED_PROMPTS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => sendChat(q)}
                        className="rounded-full border border-line bg-cream px-3 py-1.5 text-[11px] font-semibold text-forest transition hover:border-forest hover:bg-mint/45"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((m, idx) => (
                  <div key={idx} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                    <div
                      className={`max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-3 leading-relaxed shadow-sm ${
                        m.role === 'user'
                          ? 'rounded-br-sm bg-forest text-white'
                          : m.isError
                          ? 'rounded-bl-sm border border-red-200 bg-red-50 text-red-900'
                          : 'rounded-bl-sm border border-line bg-paper text-ink'
                      }`}
                    >
                      {m.text}
                    </div>
                    {m.needsHumanSupport && (
                      <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-900">
                        <LifeBuoy className="h-3.5 w-3.5 text-amberink" />
                        Human support recommended — automated assistant never replaces moderators.
                      </div>
                    )}
                    {m.quickLinks?.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {m.quickLinks.map((ql) => (
                          <Link
                            key={ql.to}
                            to={ql.to}
                            className="rounded-full border border-forest/30 bg-paper px-3 py-1 text-[11px] font-semibold text-forest hover:bg-mint/45"
                          >
                            {ql.label} →
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}

              {chatBusy && (
                <div className="flex items-start">
                  <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-line bg-paper px-4 py-3 shadow-sm">
                    <span className="h-2 w-2 rounded-full bg-forest animate-pulse-dot" />
                    <span className="h-2 w-2 rounded-full bg-forest animate-pulse-dot [animation-delay:150ms]" />
                    <span className="h-2 w-2 rounded-full bg-forest animate-pulse-dot [animation-delay:300ms]" />
                    <span className="ml-1.5 text-[11px] text-ink/60">Querying live NEEDNEST records...</span>
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-line bg-paper p-4">
              {messages.length > 0 && (
                <div className="mb-2.5 flex flex-wrap gap-1.5">
                  {SUGGESTED_PROMPTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendChat(q)}
                      className="rounded-full border border-line bg-cream px-2.5 py-1 text-[10px] font-medium text-forest hover:border-forest/40"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendChat();
                }}
                className="flex gap-2"
              >
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Type your question..."
                  className="input-field"
                />
                <button type="submit" disabled={chatBusy || !input.trim()} className="btn-primary px-4">
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          </section>

          {/* Smart Matching Agent Tool */}
          <section className="card-surface flex flex-col p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-forest">
                <Target className="h-4 w-4 text-amberink" />
                Smart Matching Agent
              </div>
              <StatusBadge status="GREEN" />
            </div>
            <h2 className="mt-2 font-serif text-2xl font-medium text-darkgreen">
              Find Best-Fit Donations
            </h2>
            <p className="mt-1 text-xs text-ink/70">
              Scores live listings by category, city, quantity, condition, and food expiry window. Never auto-approves transfers.
            </p>

            <form onSubmit={runSmartMatch} className="mt-4 grid gap-3 sm:grid-cols-2">
              <select
                value={matchCategory}
                onChange={(e) => setMatchCategory(e.target.value)}
                aria-label="Match category"
                className="input-field"
              >
                <option value="">Any Category</option>
                <option value="food">Food &amp; Groceries</option>
                <option value="clothing">Clothing</option>
                <option value="books">Books &amp; Education</option>
                <option value="furniture">Furniture &amp; Home</option>
                <option value="essentials">Daily Essentials</option>
              </select>
              <input
                value={matchCity}
                onChange={(e) => setMatchCity(e.target.value)}
                placeholder="City (e.g. Bengaluru, Mumbai)"
                className="input-field"
              />
              <input
                type="number"
                min={1}
                value={matchQty}
                onChange={(e) => setMatchQty(e.target.value)}
                placeholder="Needed quantity (optional)"
                className="input-field"
              />
              <select
                value={matchUrgency}
                onChange={(e) => setMatchUrgency(e.target.value)}
                aria-label="Urgency"
                className="input-field"
              >
                <option value="normal">Normal Urgency</option>
                <option value="high">High Urgency (prioritize short-expiry)</option>
              </select>
              <button type="submit" disabled={matchingBusy} className="btn-primary sm:col-span-2 justify-center text-xs">
                {matchingBusy ? 'Scoring matches...' : 'Run Smart Matching Agent'}
              </button>
            </form>

            {matchError && (
              <p className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-900">
                {matchError}
              </p>
            )}
            {matchSummary && <p className="mt-4 text-xs font-medium text-forest">{matchSummary}</p>}

            <div className="mt-4 flex-1 space-y-3 overflow-y-auto max-h-[300px]">
              {matches.map((m) => (
                <Link
                  key={m.listing.id}
                  to={`/donations/${m.listing.id}`}
                  className="block rounded-2xl border border-line bg-cream/60 p-4 transition hover:border-freshgreen hover:bg-paper"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-serif text-base font-medium text-darkgreen">
                      {m.listing.title}
                    </span>
                    <span className="rounded-full bg-mint px-2.5 py-0.5 text-[10px] font-bold text-darkgreen">
                      {m.matchScore}% Match
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-ink/70">
                    {m.listing.locationArea}, {m.listing.locationCity} · {m.listing.quantityAvailable} {m.listing.unit}
                  </p>
                  <p className="mt-1 text-[11px] text-forest">{m.reasons.join(' · ')}</p>
                </Link>
              ))}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-[11px] text-ink/60">
              <span className="inline-flex items-center gap-1">
                <Building2 className="h-3.5 w-3.5 text-amberink" /> Verified NGOs only
              </span>
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-forest" /> Human request required
              </span>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
