import React, { useState } from 'react';
import { Mail, Phone, HelpCircle, ShieldAlert } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ErrorBanner } from '../components/UIState';

export default function SupportPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    setError('');
    try {
      await apiFetch('/api/support/contact', {
        method: 'POST',
        body: JSON.stringify({ name, email, subject, message }),
      });
      setSubmitted(true);
      setSubject('');
      setMessage('');
      showToast('Support message recorded for human review.', 'success');
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="border-b border-line pb-6">
        <p className="text-[11px] font-bold uppercase tracking-[2px] text-orange">
          HELP & SUPPORT
        </p>
        <h1 className="mt-2 font-serif text-3xl font-medium text-darkgreen sm:text-4xl">
          How can we help?
        </h1>
        <p className="mt-1.5 text-sm text-ink/70">
          Contact details below are placeholders until live organisational contact lines are configured.
        </p>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-5">
          <div className="card-surface p-6 text-xs">
            <h2 className="font-serif text-xl font-medium text-darkgreen">Contact Desk (Placeholder)</h2>
            <div className="mt-4 space-y-3 text-ink/80">
              <p className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-orange" />
                <span>support@neednest.example (Placeholder)</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-orange" />
                <span>+91-80-4000-0000 (Placeholder)</span>
              </p>
            </div>
          </div>

          <div className="card-surface p-6 text-xs space-y-3">
            <h2 className="flex items-center gap-2 font-serif text-xl font-medium text-darkgreen">
              <HelpCircle className="h-5 w-5 text-orange" /> Quick Answers
            </h2>
            <div>
              <p className="font-semibold text-darkgreen">How do I report an unsafe or expired food listing?</p>
              <p className="mt-0.5 text-ink/70">
                Open the listing and click <strong>Report</strong>, or submit the issue form on this page. Moderators review all reports.
              </p>
            </div>
            <div>
              <p className="font-semibold text-darkgreen">Why is my NGO still Pending?</p>
              <p className="mt-0.5 text-ink/70">
                Verification badges are granted only after a human administrator checks your registration reference.
              </p>
            </div>
            <div className="rounded-xl bg-amber-50 p-3 text-amber-900">
              <p className="flex items-center gap-1.5 font-semibold">
                <ShieldAlert className="h-4 w-4 text-orange" /> Human Support Transparency
              </p>
              <p className="mt-1">
                Messages submitted here go directly to the human administrator queue. Our AI assistant never pretends to be a human agent.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="card-surface space-y-4 p-6 sm:p-8">
          <h2 className="font-serif text-2xl font-medium text-darkgreen">Send a Support or Issue Report</h2>
          <ErrorBanner message={error} />
          {submitted && (
            <div className="rounded-xl border border-emerald-200 bg-mint/40 p-3 text-xs text-darkgreen">
              Thank you — your message has been saved for human administrator review.
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">Your Name *</label>
              <input required value={name} onChange={(e) => setName(e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Your Email *</label>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input-field" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Subject *</label>
            <input
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Pickup dispute, NGO verification inquiry, bug report"
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Message *</label>
            <textarea
              required
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Describe how our support team can assist..."
              className="input-field"
            />
          </div>
          <button type="submit" disabled={sending} className="btn-primary w-full justify-center">
            {sending ? 'Submitting...' : 'Submit to Human Support Queue'}
          </button>
        </form>
      </div>
    </div>
  );
}
