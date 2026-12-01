import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  MapPin,
  Package,
  Calendar,
  Heart,
  ShieldAlert,
  ArrowUpRight,
  CheckCircle2,
  Thermometer,
  Box,
} from 'lucide-react';
import { apiFetch, resolveMediaUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Modal, CategoryLabel, StatusBadge } from './UIState';
import { SafeEditorialImage, CATEGORY_IMAGES } from './Illustrations';

export default function DonationPreviewModal({ listing, open, onClose, onToggleSave, onRequested }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [qty, setQty] = useState(1);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!listing) return null;

  const isOwner = user && user.id === listing.donorId;
  const isAvailable =
    ['AVAILABLE', 'PARTIALLY_CLAIMED'].includes(listing.status) && listing.quantityAvailable > 0;
  const primaryImage = listing.images?.[0]?.url
    ? resolveMediaUrl(listing.images[0].url)
    : CATEGORY_IMAGES[listing.categorySlug] || CATEGORY_IMAGES.essentials;
  const isFood = listing.categorySlug === 'food';
  const metadataEntries = Object.entries(listing.metadata || {}).filter(([, val]) => val);

  const handleQuickRequest = async (e) => {
    e.preventDefault();
    if (!user) {
      onClose?.();
      navigate('/auth', { state: { from: `/donations/${listing.id}` } });
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch('/api/requests', {
        method: 'POST',
        body: JSON.stringify({
          listingId: listing.id,
          quantityRequested: Number(qty),
          message,
        }),
      });
      showToast('Donation request submitted! Donor has been notified.', 'success');
      setMessage('');
      onRequested?.(res.request);
      onClose?.();
      navigate(`/requests/${res.request.id}`);
    } catch (err) {
      showToast(err.message || 'Unable to submit request.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Donation Preview" maxWidth="max-w-3xl">
      <div className="grid gap-6 md:grid-cols-[1fr_1.15fr]">
        <div className="space-y-4">
          <div className="relative h-60 w-full overflow-hidden rounded-2xl border border-line bg-cream">
            <SafeEditorialImage
              src={primaryImage}
              fallbackCategory={listing.categorySlug}
              alt={listing.title}
              className="h-full w-full object-cover"
            />
            <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
              <CategoryLabel slug={listing.categorySlug} />
              {listing.isDemo && (
                <span className="rounded-full bg-darkgreen/85 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cream">
                  Demo
                </span>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-cream/70 p-4 text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-ink/60">Condition</span>
              <span className="font-semibold text-darkgreen">{listing.condition}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-ink/60">Availability</span>
              <span className="font-semibold text-forest">
                {listing.quantityAvailable} / {listing.quantityTotal} {listing.unit}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-ink/60">Pickup Area</span>
              <span className="font-medium text-ink">
                {listing.locationArea}, {listing.locationCity}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-ink/60">Listed</span>
              <span className="text-ink/80">{new Date(listing.createdAt).toLocaleDateString()}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between space-y-4">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <StatusBadge status={listing.status} />
              {onToggleSave && (
                <button
                  type="button"
                  onClick={() => onToggleSave(listing.id)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1 text-xs font-semibold text-forest transition hover:border-forest/40"
                >
                  <Heart
                    className={`h-3.5 w-3.5 ${listing.isSaved ? 'fill-orange text-orange' : ''}`}
                  />
                  {listing.isSaved ? 'Saved' : 'Save'}
                </button>
              )}
            </div>

            <h3 className="mt-3 font-serif text-2xl font-medium leading-snug text-darkgreen">
              {listing.title}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-ink/80">{listing.description}</p>

            {isFood && (
              <div className="mt-4 rounded-2xl border border-orange/40 bg-amber-50/70 p-3.5 text-xs text-amber-950 space-y-1.5">
                <p className="flex items-center gap-1.5 font-semibold">
                  <ShieldAlert className="h-4 w-4 text-amberink" />
                  Food Safety & Storage Details
                </p>
                <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-amberink" />
                    Best before:{' '}
                    <strong>
                      {listing.expiryDate ? new Date(listing.expiryDate).toLocaleDateString() : 'N/A'}
                    </strong>
                  </span>
                  <span className="flex items-center gap-1">
                    <Box className="h-3.5 w-3.5 text-amberink" />
                    {listing.packagingStatus || 'Sealed'}
                  </span>
                  <span className="col-span-2 flex items-center gap-1">
                    <Thermometer className="h-3.5 w-3.5 text-amberink" />
                    Storage: {listing.storageConditions || 'Cool dry pantry'}
                  </span>
                </div>
              </div>
            )}

            {metadataEntries.length > 0 && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                {metadataEntries.slice(0, 4).map(([k, v]) => (
                  <div key={k} className="rounded-xl bg-cream px-3 py-2 text-[11px]">
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-ink/50">
                      {k.replace(/([A-Z])/g, ' $1')}
                    </span>
                    <span className="font-medium text-darkgreen">{String(v)}</span>
                  </div>
                ))}
              </div>
            )}

            {listing.pickupNotes && (
              <p className="mt-3 flex items-start gap-2 rounded-xl bg-mint/40 px-3 py-2 text-xs text-darkgreen">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-forest" />
                <span>{listing.pickupNotes}</span>
              </p>
            )}
          </div>

          <div className="border-t border-line pt-4">
            {isAvailable && !isOwner ? (
              <form onSubmit={handleQuickRequest} className="space-y-3">
                <div className="grid grid-cols-[110px_1fr] gap-2.5">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-ink/75">
                      Qty ({listing.unit})
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={listing.quantityAvailable}
                      value={qty}
                      onChange={(e) => setQty(e.target.value)}
                      className="input-field py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-ink/75">
                      Note to donor
                    </label>
                    <input
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Who will collect & preferred time..."
                      className="input-field py-2 text-xs"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="submit" disabled={submitting} className="btn-primary flex-1 py-2.5 text-xs">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {submitting
                      ? 'Submitting...'
                      : user
                      ? 'Request Donation'
                      : 'Sign In to Request'}
                  </button>
                  <Link
                    to={`/donations/${listing.id}`}
                    onClick={onClose}
                    className="btn-secondary py-2.5 text-xs"
                  >
                    Full Page
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </form>
            ) : (
              <div className="flex flex-wrap gap-2">
                <Link
                  to={`/donations/${listing.id}`}
                  onClick={onClose}
                  className="btn-primary flex-1 py-2.5 text-xs"
                >
                  <Package className="h-3.5 w-3.5" />
                  Open Full Listing
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
