import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Clock,
  Sparkles,
  Building2,
  CheckCircle2,
  LayoutGrid,
  Truck,
  Settings,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { useToast } from '../context/ToastContext';
import DashboardShell from '../components/DashboardShell';
import { SkeletonDashboard, EmptyState, ErrorBanner, StatusBadge } from '../components/UIState';

export default function NgoDashboardPage() {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Editable org profile fields
  const [description, setDescription] = useState('');
  const [collectionInfo, setCollectionInfo] = useState('');
  const [operatingHours, setOperatingHours] = useState('');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);

  const loadNgo = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch('/api/dashboard/ngo');
      setData(res);
      setDescription(res.ngo.description || '');
      setCollectionInfo(res.ngo.collectionInfo || '');
      setOperatingHours(res.ngo.operatingHours || '');
      setPhone(res.ngo.phone || '');
    } catch (err) {
      setError(err.message || 'Unable to load NGO dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNgo();
  }, []);

  const handleSaveOrg = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch(`/api/ngos/${data.ngo.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ description, collectionInfo, operatingHours, phone }),
      });
      showToast('Organisation profile updated.', 'success');
      await loadNgo();
      setTab('overview');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <SkeletonDashboard />
      </div>
    );
  }

  if (error || !data?.ngo) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <ErrorBanner message={error || 'No NGO profile found.'} />
      </div>
    );
  }

  const { ngo, matchingDonations, requests } = data;

  const sidebarItems = [
    { id: 'overview', label: 'Operations Overview', icon: LayoutGrid },
    { id: 'matches', label: 'Smart Matches', icon: Sparkles, badge: matchingDonations?.length || 0 },
    { id: 'collections', label: 'Collections', icon: Truck, badge: requests?.length || 0 },
    { id: 'settings', label: 'Org Profile', icon: Settings },
  ];

  const completionTotal = ngo.impactStats?.totalRequests || 0;
  const completedCount = ngo.impactStats?.completedCollections || 0;
  const completionRate = completionTotal > 0 ? Math.round((completedCount / completionTotal) * 100) : 0;

  return (
    <DashboardShell
      eyebrow="NGO Operations Hub"
      title={ngo.name}
      subtitle={`${ngo.city} · Accepted categories: ${ngo.acceptedCategories.join(', ')}`}
      activeTab={tab}
      onTabChange={setTab}
      sidebarItems={sidebarItems}
      actions={
        <>
          <Link to={`/ngos/${ngo.id}`} className="btn-secondary py-2.5 text-xs">
            Public Profile
          </Link>
          <button onClick={() => setTab('settings')} className="btn-primary py-2.5 text-xs">
            <Building2 className="h-3.5 w-3.5" />
            Edit Org Info
          </button>
        </>
      }
      sidebarFooter={
        <div className="space-y-2 text-[11px]">
          {ngo.isVerified ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-mint px-2.5 py-1 font-bold text-darkgreen">
              <ShieldCheck className="h-3.5 w-3.5 text-forest" />
              VERIFIED NGO
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 font-bold text-amber-900">
              <Clock className="h-3.5 w-3.5" />
              {ngo.verificationStatus}
            </span>
          )}
          <p className="text-ink/65">
            Completion rate: <strong>{completionRate}%</strong>
          </p>
        </div>
      }
    >
      {!ngo.isVerified && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
          <strong>Pending Administrator Verification:</strong> Your organisation cannot display a Verified badge in the public directory until an administrator approves your submitted registration documents.
        </div>
      )}

      {/* Impact KPI Cards */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="card-surface p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink/55">Total Requests</p>
          <p className="mt-2 font-serif text-3xl text-forest">{ngo.impactStats?.totalRequests || 0}</p>
        </div>
        <div className="card-surface p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink/55">Active Collections</p>
          <p className="mt-2 font-serif text-3xl text-forest">{ngo.impactStats?.activeCollections || 0}</p>
        </div>
        <div className="card-surface p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink/55">Completed Collections</p>
          <p className="mt-2 font-serif text-3xl text-forest">{ngo.impactStats?.completedCollections || 0}</p>
        </div>
        <div className="card-surface p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink/55">Units Redistributed</p>
          <p className="mt-2 font-serif text-3xl text-forest">{ngo.impactStats?.itemsCollected || 0}</p>
        </div>
      </div>

      {tab === 'overview' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="card-surface p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-medium text-darkgreen">Top AI Matched Donations</h2>
              <button type="button" onClick={() => setTab('matches')} className="text-xs font-semibold text-forest hover:text-amberink">
                See all →
              </button>
            </div>
            <div className="mt-4 space-y-3">
              {matchingDonations?.length ? (
                matchingDonations.slice(0, 3).map((m) => (
                  <Link
                    key={m.listing.id}
                    to={`/donations/${m.listing.id}`}
                    className="block rounded-2xl border border-line bg-cream/60 p-4 transition hover:border-freshgreen hover:bg-paper"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-serif text-base font-medium text-darkgreen">{m.listing.title}</span>
                      <span className="rounded-full bg-mint px-2.5 py-0.5 text-[10px] font-bold text-darkgreen">
                        {m.matchScore}% match
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-ink/70">
                      {m.listing.locationArea}, {m.listing.locationCity} · {m.listing.quantityAvailable} {m.listing.unit}
                    </p>
                  </Link>
                ))
              ) : (
                <p className="rounded-xl bg-cream/60 p-5 text-xs text-ink/65">
                  No new matching donations right now.
                </p>
              )}
            </div>
          </div>

          <div className="card-surface p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-medium text-darkgreen">Collection Timeline</h2>
              <button type="button" onClick={() => setTab('collections')} className="text-xs font-semibold text-forest hover:text-amberink">
                Manage →
              </button>
            </div>
            {requests?.length ? (
              <ol className="mt-4 space-y-3 border-l-2 border-mint pl-4">
                {requests.slice(0, 4).map((req) => (
                  <li key={req.id} className="relative text-xs">
                    <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-paper bg-forest" />
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <StatusBadge status={req.status} />
                        <p className="mt-1 font-semibold text-darkgreen">{req.listing.title}</p>
                        <p className="text-[11px] text-ink/65">
                          {req.quantityRequested} {req.listing.unit} · Donor: {req.listing.donor?.name}
                        </p>
                      </div>
                      <Link to={`/requests/${req.id}`} className="shrink-0 font-semibold text-forest hover:text-amberink">
                        Open →
                      </Link>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-4 rounded-xl bg-cream/60 p-5 text-xs text-ink/65">
                No collection requests submitted yet.
              </p>
            )}
          </div>
        </div>
      )}

      {tab === 'matches' && (
        <section>
          <div className="flex items-center justify-between">
            <div>
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amberink">
                <Sparkles className="h-3.5 w-3.5" /> Smart Matching Agent
              </p>
              <h2 className="mt-1 font-serif text-2xl font-medium text-darkgreen">
                Recommended Available Donations
              </h2>
            </div>
            <Link to="/explore" className="text-xs font-semibold text-forest hover:text-amberink">
              Browse all →
            </Link>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {matchingDonations?.length ? (
              matchingDonations.map((m) => (
                <div key={m.listing.id} className="card-surface flex flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-mint px-2.5 py-0.5 text-[10px] font-bold text-darkgreen">
                        {m.matchScore}% Match Score
                      </span>
                      <span className="text-[11px] text-ink/60">
                        {m.listing.locationArea}, {m.listing.locationCity}
                      </span>
                    </div>
                    <h3 className="mt-2 font-serif text-lg text-darkgreen">{m.listing.title}</h3>
                    <p className="mt-1 text-xs text-ink/70">
                      {m.listing.quantityAvailable} {m.listing.unit} · {m.listing.condition}
                    </p>
                    <ul className="mt-2.5 space-y-1 text-[11px] text-forest">
                      {m.reasons.map((r) => (
                        <li key={r} className="flex items-center gap-1.5">
                          <CheckCircle2 className="h-3 w-3 shrink-0 text-amberink" />
                          {r}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="mt-4">
                    <Link to={`/donations/${m.listing.id}`} className="btn-primary w-full justify-center py-2 text-xs">
                      Review &amp; Request Donation
                    </Link>
                  </div>
                </div>
              ))
            ) : (
              <EmptyState title="No matching donations right now" description="Check back soon as community members post new items." />
            )}
          </div>
        </section>
      )}

      {tab === 'collections' && (
        <section>
          <h2 className="font-serif text-2xl font-medium text-darkgreen">Collection Requests</h2>
          <div className="mt-4 space-y-3">
            {requests?.length ? (
              requests.map((req) => (
                <div key={req.id} className="card-surface flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                  <div>
                    <StatusBadge status={req.status} />
                    <h3 className="mt-1.5 font-serif text-lg text-darkgreen">{req.listing.title}</h3>
                    <p className="text-xs text-ink/70">
                      Qty: {req.quantityRequested} {req.listing.unit} · Donor: {req.listing.donor?.name}
                    </p>
                  </div>
                  <Link to={`/requests/${req.id}`} className="btn-secondary py-2 text-xs">
                    Manage Collection →
                  </Link>
                </div>
              ))
            ) : (
              <EmptyState title="No collection requests yet" description="Request a matched donation to start coordinating pickup." />
            )}
          </div>
        </section>
      )}

      {tab === 'settings' && (
        <form onSubmit={handleSaveOrg} className="card-surface space-y-4 p-6 text-xs">
          <h2 className="font-serif text-xl text-darkgreen">Edit Organisation Details</h2>
          <div>
            <label className="mb-1 block font-semibold">Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="input-field"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold">Operating Hours</label>
              <input
                value={operatingHours}
                onChange={(e) => setOperatingHours(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Contact Phone</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} className="input-field" />
            </div>
          </div>
          <div>
            <label className="mb-1 block font-semibold">Collection Info</label>
            <input
              value={collectionInfo}
              onChange={(e) => setCollectionInfo(e.target.value)}
              className="input-field"
            />
          </div>
          <button type="submit" disabled={saving} className="btn-primary text-xs">
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </form>
      )}
    </DashboardShell>
  );
}
