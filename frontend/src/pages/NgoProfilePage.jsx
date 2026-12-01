import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ShieldCheck,
  MapPin,
  Mail,
  Phone,
  Globe,
  Clock,
  Truck,
  ArrowLeft,
  CheckCircle2,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { useToast } from '../context/ToastContext';
import { LoadingState, ErrorBanner, StatusBadge } from '../components/UIState';

export default function NgoProfilePage() {
  const { id } = useParams();
  const { showToast } = useToast();

  const [ngo, setNgo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    setLoading(true);
    apiFetch(`/api/ngos/${id}`)
      .then((res) => setNgo(res.ngo))
      .catch((err) => setError(err.message || 'NGO profile not found.'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleContact = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await apiFetch(`/api/ngos/${id}/contact`, {
        method: 'POST',
        body: JSON.stringify({ senderName, senderEmail, message }),
      });
      showToast(res.message || 'Message delivered to NGO.', 'success');
      setSenderName('');
      setSenderEmail('');
      setMessage('');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <LoadingState label="Loading NGO profile..." />
      </div>
    );
  }

  if (error || !ngo) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <ErrorBanner message={error || 'NGO not found.'} />
        <Link to="/ngos" className="btn-secondary mt-4 text-xs">
          Back to NGO Directory
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-cream/35">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <Link
          to="/ngos"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest transition hover:text-amberink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to NGO Directory
        </Link>

        {/* Organization Header Banner */}
        <div className="mt-5 overflow-hidden rounded-3xl border border-line bg-paper shadow-card">
          <div className="bg-gradient-to-r from-forest via-darkgreen to-forest px-6 py-8 text-cream sm:px-10">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-cream font-serif text-3xl text-forest shadow-soft">
                  {ngo.name.charAt(0)}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    {ngo.isVerified ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-mint px-3 py-0.5 text-[11px] font-bold text-darkgreen">
                        <ShieldCheck className="h-3.5 w-3.5 text-forest" />
                        Verified NGO
                      </span>
                    ) : (
                      <StatusBadge status={ngo.verificationStatus} />
                    )}
                    {ngo.isDemo && (
                      <span className="rounded-full bg-white/15 px-3 py-0.5 text-[11px] font-semibold text-cream">
                        Illustrative Demo Organisation
                      </span>
                    )}
                  </div>
                  <h1 className="mt-2 font-serif text-3xl font-medium text-white sm:text-4xl">
                    {ngo.name}
                  </h1>
                  <p className="mt-1 text-xs text-mint/85">
                    Registration #: {ngo.registrationNumber} · {ngo.city}
                  </p>
                </div>
              </div>
              <Link to="/donate" className="btn-accent shrink-0 text-xs">
                Donate Items to Community
              </Link>
            </div>
          </div>

          {/* Impact Bar */}
          <div className="grid grid-cols-3 divide-x divide-line border-b border-line bg-cream/60 text-center">
            <div className="p-4 sm:p-5">
              <p className="font-serif text-2xl font-medium text-forest sm:text-3xl">
                {ngo.impactStats?.completedCollections || 0}
              </p>
              <p className="mt-1 text-[11px] font-medium text-ink/65">Completed Collections</p>
            </div>
            <div className="p-4 sm:p-5">
              <p className="font-serif text-2xl font-medium text-forest sm:text-3xl">
                {ngo.impactStats?.itemsCollected || 0}
              </p>
              <p className="mt-1 text-[11px] font-medium text-ink/65">Units Collected</p>
            </div>
            <div className="p-4 sm:p-5">
              <p className="font-serif text-2xl font-medium text-forest sm:text-3xl">
                {ngo.impactStats?.activeCollections || 0}
              </p>
              <p className="mt-1 text-[11px] font-medium text-ink/65">Active Pickups</p>
            </div>
          </div>

          <div className="grid gap-8 p-6 sm:p-10 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="space-y-6">
              <div>
                <h2 className="font-serif text-xl font-medium text-darkgreen">About This Organisation</h2>
                <p className="mt-2 text-sm leading-relaxed text-ink/80">{ngo.description}</p>
              </div>

              <div className="grid gap-4 rounded-2xl border border-line bg-cream/55 p-5 text-xs sm:grid-cols-2">
                <div className="space-y-3">
                  <p className="font-bold uppercase tracking-wider text-forest">Contact &amp; Location</p>
                  <p className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amberink" />
                    <span>
                      {ngo.address}, {ngo.city}
                    </span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Mail className="h-4 w-4 shrink-0 text-amberink" />
                    <span>{ngo.email}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Phone className="h-4 w-4 shrink-0 text-amberink" />
                    <span>{ngo.phone}</span>
                  </p>
                  {ngo.website && (
                    <p className="flex items-center gap-2">
                      <Globe className="h-4 w-4 shrink-0 text-amberink" />
                      <span className="break-all text-forest">{ngo.website}</span>
                    </p>
                  )}
                </div>

                <div className="space-y-3">
                  <p className="font-bold uppercase tracking-wider text-forest">Donation Requirements</p>
                  {ngo.operatingHours && (
                    <p className="flex items-start gap-2">
                      <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amberink" />
                      <span>{ngo.operatingHours}</span>
                    </p>
                  )}
                  {ngo.collectionInfo && (
                    <p className="flex items-start gap-2">
                      <Truck className="mt-0.5 h-4 w-4 shrink-0 text-amberink" />
                      <span>{ngo.collectionInfo}</span>
                    </p>
                  )}
                  <div>
                    <p className="font-semibold text-darkgreen">Service Areas:</p>
                    <p className="mt-0.5 text-ink/75">{ngo.areasServed.join(', ')}</p>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-serif text-lg font-medium text-darkgreen">Accepted Donation Categories</h3>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {ngo.acceptedCategories.map((c) => (
                    <span
                      key={c}
                      className="inline-flex items-center gap-1.5 rounded-full border border-freshgreen/40 bg-mint/45 px-3.5 py-1 text-xs font-semibold uppercase text-darkgreen"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-forest" />
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Contact NGO Form */}
            <div className="rounded-2xl border border-line bg-cream/65 p-6">
              <h2 className="font-serif text-xl font-medium text-darkgreen">Contact This NGO</h2>
              <p className="mt-1 text-xs text-ink/70">
                Ask about bulk pickup schedules, drop-off timings, or urgent needs.
              </p>
              <form onSubmit={handleContact} className="mt-4 space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold">Your Name *</label>
                  <input
                    required
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Your Email *</label>
                  <input
                    type="email"
                    required
                    value={senderEmail}
                    onChange={(e) => setSenderEmail(e.target.value)}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Message *</label>
                  <textarea
                    required
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Describe what you'd like to coordinate..."
                    className="input-field"
                  />
                </div>
                <button type="submit" disabled={sending} className="btn-primary w-full justify-center text-xs">
                  {sending ? 'Sending...' : 'Send Message to NGO'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
