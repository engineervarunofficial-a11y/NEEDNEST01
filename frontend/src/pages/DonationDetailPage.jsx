import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  MapPin,
  Package,
  Calendar,
  Heart,
  Flag,
  Building2,
  ShieldCheck,
  AlertTriangle,
  Pencil,
  Trash2,
  ArrowLeft,
  Lock,
} from 'lucide-react';
import { apiFetch, resolveMediaUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  LoadingState,
  ErrorBanner,
  StatusBadge,
  CategoryLabel,
  Modal,
} from '../components/UIState';
import { SafeEditorialImage, CATEGORY_IMAGES } from '../components/Illustrations';

export default function DonationDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [listing, setListing] = useState(null);
  const [myRequest, setMyRequest] = useState(null);
  const [ngoRecs, setNgoRecs] = useState([]);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [qty, setQty] = useState(1);
  const [message, setMessage] = useState('');
  const [requesting, setRequesting] = useState(false);

  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportDetails, setReportDetails] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setActiveImageIdx(0);
    apiFetch(`/api/listings/${id}`)
      .then((res) => {
        if (!active) return;
        setListing(res.listing);
        setMyRequest(res.myRequest || null);
        return apiFetch('/api/ai/recommend-ngos', {
          method: 'POST',
          body: JSON.stringify({
            categorySlug: res.listing.categorySlug,
            city: res.listing.locationCity,
            area: res.listing.locationArea,
          }),
        });
      })
      .then((recRes) => {
        if (active && recRes) setNgoRecs(recRes.recommendations || []);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Listing could not be loaded.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const handleRequest = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/auth', { state: { from: `/donations/${id}` } });
      return;
    }
    setRequesting(true);
    try {
      const res = await apiFetch('/api/requests', {
        method: 'POST',
        body: JSON.stringify({
          listingId: listing.id,
          quantityRequested: Number(qty),
          message,
        }),
      });
      setMyRequest(res.request);
      showToast('Donation request submitted! The donor has been notified.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setRequesting(false);
    }
  };

  const handleToggleSave = async () => {
    if (!user) {
      showToast('Please sign in to save listings.', 'info');
      return;
    }
    try {
      const res = await apiFetch(`/api/listings/${listing.id}/save`, { method: 'POST' });
      setListing((prev) => ({ ...prev, isSaved: res.saved }));
      showToast(res.saved ? 'Saved listing.' : 'Removed from saved.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Remove this donation listing?')) return;
    try {
      await apiFetch(`/api/listings/${listing.id}`, { method: 'DELETE' });
      showToast('Listing removed.', 'success');
      navigate('/dashboard');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleReport = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/auth');
      return;
    }
    try {
      await apiFetch(`/api/listings/${listing.id}/report`, {
        method: 'POST',
        body: JSON.stringify({
          type: listing.categorySlug === 'food' ? 'FOOD_SAFETY' : 'LISTING_ISSUE',
          reason: reportReason,
          details: reportDetails,
        }),
      });
      showToast('Report submitted for human administrator review.', 'success');
      setShowReport(false);
      setReportReason('');
      setReportDetails('');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <LoadingState label="Loading donation details..." />
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <ErrorBanner message={error || 'Donation not found.'} />
        <Link to="/explore" className="btn-secondary mt-4 text-xs">
          Back to Explore
        </Link>
      </div>
    );
  }

  const isOwner = user && user.id === listing.donorId;
  const canRequest =
    !isOwner &&
    ['AVAILABLE', 'PARTIALLY_CLAIMED'].includes(listing.status) &&
    listing.quantityAvailable > 0 &&
    !myRequest;

  const metadataEntries = Object.entries(listing.metadata || {}).filter(([, val]) => val);
  const rawImg = listing.images?.[activeImageIdx]?.url;
  const displayImg = rawImg
    ? rawImg.startsWith('/api/placeholder-image/')
      ? CATEGORY_IMAGES[listing.categorySlug] || resolveMediaUrl(rawImg)
      : resolveMediaUrl(rawImg)
    : CATEGORY_IMAGES[listing.categorySlug] || CATEGORY_IMAGES.essentials;

  return (
    <div className="bg-cream/35">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest transition hover:text-amberink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Marketplace
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={handleToggleSave} className="btn-secondary py-2 text-xs">
              <Heart className={`h-3.5 w-3.5 ${listing.isSaved ? 'fill-orange text-orange' : ''}`} />
              {listing.isSaved ? 'Saved' : 'Save'}
            </button>
            {isOwner && (
              <>
                <Link to={`/donate?edit=${listing.id}`} className="btn-secondary py-2 text-xs">
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </Link>
                <button onClick={handleDelete} className="btn-secondary py-2 text-xs text-red-700">
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </>
            )}
            {!isOwner && (
              <button
                onClick={() => setShowReport(true)}
                className="btn-secondary py-2 text-xs text-ink/75"
              >
                <Flag className="h-3.5 w-3.5" />
                Report
              </button>
            )}
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="space-y-6">
            <div className="card-surface overflow-hidden">
              <div className="relative h-80 w-full bg-cream sm:h-96">
                <SafeEditorialImage
                  src={displayImg}
                  fallbackCategory={listing.categorySlug}
                  alt={listing.title}
                  className="h-full w-full object-cover"
                />
              </div>
              {listing.images?.length > 1 && (
                <div className="flex gap-2.5 overflow-x-auto border-t border-line bg-cream/60 p-3">
                  {listing.images.map((img, idx) => (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => setActiveImageIdx(idx)}
                      className={`overflow-hidden rounded-xl border-2 transition ${
                        activeImageIdx === idx ? 'border-forest' : 'border-transparent opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={resolveMediaUrl(img.url)}
                        alt={img.altText || listing.title}
                        className="h-16 w-20 object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="card-surface p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2">
                <CategoryLabel slug={listing.categorySlug} />
                <StatusBadge status={listing.status} />
                {listing.isDemo && (
                  <span className="rounded-full bg-cream px-2.5 py-0.5 text-[10px] font-semibold text-ink/70">
                    DEMO LISTING
                  </span>
                )}
              </div>

              <h1 className="mt-4 font-serif text-3xl font-medium text-darkgreen">
                {listing.title}
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-ink/80">{listing.description}</p>

              {listing.categorySlug === 'food' && (
                <div className="mt-5 rounded-2xl border border-orange/45 bg-amber-50/75 p-4 text-xs text-amber-950">
                  <p className="flex items-center gap-1.5 font-semibold">
                    <AlertTriangle className="h-4 w-4 text-amberink" />
                    Food Handling &amp; Expiry Information
                  </p>
                  <div className="mt-2.5 grid gap-2 sm:grid-cols-3">
                    <div>
                      <span className="text-ink/60">Best before:</span>{' '}
                      <strong>
                        {listing.expiryDate ? new Date(listing.expiryDate).toLocaleDateString() : 'N/A'}
                      </strong>
                    </div>
                    <div>
                      <span className="text-ink/60">Packaging:</span>{' '}
                      <strong>{listing.packagingStatus || 'Unspecified'}</strong>
                    </div>
                    <div>
                      <span className="text-ink/60">Storage:</span>{' '}
                      <strong>{listing.storageConditions || 'See notes'}</strong>
                    </div>
                  </div>
                  <p className="mt-2.5 text-[11px] text-amber-900">
                    Disclaimer: Automated checks assist screening only and never certify food as safe. Inspect items in person at pickup.
                  </p>
                </div>
              )}

              <div className="mt-6 grid gap-4 border-t border-line pt-5 text-xs sm:grid-cols-2">
                <div className="flex items-center gap-2">
                  <Package className="h-4 w-4 text-amberink" />
                  <span>
                    Available: <strong>{listing.quantityAvailable}</strong> of {listing.quantityTotal} {listing.unit}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-amberink" />
                  <span>
                    Approximate area: <strong>{listing.locationArea}, {listing.locationCity}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-amberink" />
                  <span>Listed on {new Date(listing.createdAt).toLocaleDateString()}</span>
                </div>
                <div>
                  Condition: <strong>{listing.condition}</strong>
                </div>
              </div>

              {listing.pickupNotes && (
                <div className="mt-4 rounded-xl bg-cream/85 p-3.5 text-xs text-ink/80">
                  <strong>Pickup Notes:</strong> {listing.pickupNotes}
                </div>
              )}

              {metadataEntries.length > 0 && (
                <div className="mt-6 border-t border-line pt-5">
                  <h2 className="font-serif text-lg font-medium text-darkgreen">Category Details</h2>
                  <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                    {metadataEntries.map(([k, v]) => (
                      <div key={k} className="rounded-xl bg-cream/70 px-3.5 py-2.5 text-xs">
                        <dt className="text-[10px] font-semibold uppercase tracking-wider text-ink/55">
                          {k.replace(/([A-Z])/g, ' $1')}
                        </dt>
                        <dd className="mt-0.5 font-medium text-darkgreen">{String(v)}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
            </div>
          </div>

          {/* Right Column */}
          <div className="space-y-5">
            <div className="card-surface p-6">
              <h2 className="font-serif text-xl font-medium text-darkgreen">
                {isOwner ? 'Your Listing Status' : 'Request This Donation'}
              </h2>
              <p className="mt-1.5 flex items-start gap-1.5 text-xs text-ink/70">
                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-forest" />
                <span>
                  Shared by <strong>{listing.donor?.name}</strong> ({listing.donor?.city}). Exact contact details unlock only after a request is accepted.
                </span>
              </p>

              {listing.donor?.phone && (
                <div className="mt-3 rounded-xl bg-mint/45 p-3.5 text-xs text-darkgreen">
                  <p><strong>Contact Phone:</strong> {listing.donor.phone}</p>
                  {listing.donor.address && <p className="mt-1"><strong>Pickup Address:</strong> {listing.donor.address}</p>}
                </div>
              )}

              {myRequest && (
                <div className="mt-4 rounded-2xl border border-forest/30 bg-mint/35 p-4 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-darkgreen">Your Active Request</span>
                    <StatusBadge status={myRequest.status} />
                  </div>
                  <p className="mt-2 text-ink/75">
                    Requested {myRequest.quantityRequested} {listing.unit}.
                  </p>
                  <Link to={`/requests/${myRequest.id}`} className="btn-primary mt-3 w-full py-2 text-xs">
                    Open Pickup Coordination
                  </Link>
                </div>
              )}

              {canRequest && (
                <form onSubmit={handleRequest} className="mt-4 space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold">
                      Quantity Needed (max {listing.quantityAvailable})
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={listing.quantityAvailable}
                      required
                      value={qty}
                      onChange={(e) => setQty(e.target.value)}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">
                      Message to Donor
                    </label>
                    <textarea
                      rows={3}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Share who will collect the item and your preferred pickup window..."
                      className="input-field"
                    />
                  </div>
                  <button type="submit" disabled={requesting} className="btn-primary w-full justify-center text-xs">
                    {requesting ? 'Submitting...' : user ? 'Request Donation' : 'Sign In to Request'}
                  </button>
                </form>
              )}

              {isOwner && (
                <Link to="/requests" className="btn-secondary mt-4 w-full justify-center text-xs">
                  Manage Incoming Requests
                </Link>
              )}
            </div>

            {/* NGO Recommendation Agent */}
            <div className="card-surface p-6">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-forest">
                <Building2 className="h-4 w-4 text-amberink" />
                AI Recommended Verified NGOs
              </div>
              <p className="mt-1 text-[11px] text-ink/65">
                Only admin-verified organisations accepting {listing.categorySlug} near {listing.locationCity} are recommended.
              </p>
              <div className="mt-4 space-y-3">
                {ngoRecs.length === 0 ? (
                  <p className="text-xs text-ink/60">No verified NGOs match this city yet.</p>
                ) : (
                  ngoRecs.map((rec) => (
                    <Link
                      key={rec.ngo.id}
                      to={`/ngos/${rec.ngo.id}`}
                      className="block rounded-2xl border border-line bg-cream/60 p-3.5 transition hover:border-freshgreen hover:bg-paper"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-serif text-base font-medium text-darkgreen">
                          {rec.ngo.name}
                        </span>
                        <span className="rounded-full bg-mint px-2.5 py-0.5 text-[10px] font-bold text-darkgreen">
                          {rec.score}% fit
                        </span>
                      </div>
                      <p className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-forest">
                        <ShieldCheck className="h-3 w-3 text-amberink" /> Verified NGO · {rec.ngo.city}
                      </p>
                      <p className="mt-1 text-[11px] text-ink/70">{rec.reasons.join(' · ')}</p>
                    </Link>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <Modal open={showReport} onClose={() => setShowReport(false)} title="Report This Listing" maxWidth="max-w-md">
        <form onSubmit={handleReport} className="space-y-4 text-xs">
          <p className="text-ink/70">
            Reports go straight to our human administrator safety queue.
          </p>
          <div>
            <label className="mb-1 block font-semibold">Reason *</label>
            <input
              required
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="e.g. Expired item, misleading details"
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold">Additional Context</label>
            <textarea
              rows={3}
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              placeholder="Optional extra context for moderators..."
              className="input-field"
            />
          </div>
          <button type="submit" className="btn-primary w-full justify-center text-xs">
            Submit Report
          </button>
        </form>
      </Modal>
    </div>
  );
}
