import React from 'react';
import { Link } from 'react-router-dom';
import {
  Heart,
  MapPin,
  Calendar,
  Package,
  AlertTriangle,
  Eye,
  ShieldCheck,
  Thermometer,
} from 'lucide-react';
import { resolveMediaUrl } from '../api/client';
import { CategoryLabel, StatusBadge } from './UIState';
import { SafeEditorialImage, CATEGORY_IMAGES } from './Illustrations';

export default function DonationCard({ listing, onToggleSave, onPreview }) {
  const rawImg = listing.images?.[0]?.url;
  const primaryImage = rawImg
    ? rawImg.startsWith('/api/placeholder-image/')
      ? CATEGORY_IMAGES[listing.categorySlug] || resolveMediaUrl(rawImg)
      : resolveMediaUrl(rawImg)
    : CATEGORY_IMAGES[listing.categorySlug] || CATEGORY_IMAGES.essentials;

  const isFood = listing.categorySlug === 'food';
  const isAvailable =
    ['AVAILABLE', 'PARTIALLY_CLAIMED'].includes(listing.status) && listing.quantityAvailable > 0;

  return (
    <article
      className={`card-surface group flex flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-lift ${
        isFood ? 'border-freshgreen/40' : ''
      }`}
    >
      <div className="relative h-48 w-full overflow-hidden bg-cream">
        <Link to={`/donations/${listing.id}`} className="block h-full w-full">
          <SafeEditorialImage
            src={primaryImage}
            fallbackCategory={listing.categorySlug}
            alt={listing.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-darkgreen/35 to-transparent" />

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <CategoryLabel slug={listing.categorySlug} />
          {listing.isDemo && (
            <span className="rounded-full bg-darkgreen/85 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cream">
              Demo
            </span>
          )}
        </div>

        <div className="absolute right-3 top-3 flex items-center gap-1.5">
          {onPreview && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                onPreview(listing);
              }}
              aria-label={`Quick preview ${listing.title}`}
              className="grid h-8 w-8 place-items-center rounded-full border border-white/70 bg-paper/90 text-forest shadow-sm transition hover:bg-forest hover:text-white"
            >
              <Eye className="h-3.5 w-3.5" />
            </button>
          )}
          {onToggleSave && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                onToggleSave(listing.id);
              }}
              aria-label={listing.isSaved ? 'Remove from saved' : 'Save listing'}
              className={`grid h-8 w-8 place-items-center rounded-full border shadow-sm transition ${
                listing.isSaved
                  ? 'border-orange bg-orange text-ink'
                  : 'border-white/70 bg-paper/90 text-forest hover:bg-paper'
              }`}
            >
              <Heart className={`h-4 w-4 ${listing.isSaved ? 'fill-current' : ''}`} />
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-ink/55">
            {isFood ? listing.metadata?.foodType || listing.condition : listing.condition}
          </span>
          <StatusBadge status={listing.status} />
        </div>

        <Link to={`/donations/${listing.id}`} className="mt-2 block">
          <h3 className="line-clamp-2 font-serif text-lg font-medium leading-snug text-darkgreen transition-colors group-hover:text-forest">
            {listing.title}
          </h3>
        </Link>

        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink/70">
          {listing.description}
        </p>

        {/* Separate visual treatment for Food vs Non-Food */}
        {isFood ? (
          <div
            className={`mt-3 space-y-1.5 rounded-xl px-3 py-2 text-[11px] ${
              listing.highRiskFood
                ? 'border border-amber-200 bg-amber-50/80 text-amber-950'
                : 'border border-freshgreen/30 bg-mint/45 text-darkgreen'
            }`}
          >
            <div className="flex items-center justify-between gap-1 font-semibold">
              <span className="inline-flex items-center gap-1">
                {listing.highRiskFood ? (
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amberink" />
                ) : (
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-forest" />
                )}
                {listing.highRiskFood ? 'Safety Review Flag' : 'Safety Screened'}
              </span>
              {listing.expiryDate && (
                <span>Exp: {new Date(listing.expiryDate).toLocaleDateString()}</span>
              )}
            </div>
            {listing.storageConditions && (
              <p className="flex items-center gap-1 truncate text-[10px] opacity-80">
                <Thermometer className="h-3 w-3 shrink-0" />
                {listing.storageConditions}
              </p>
            )}
          </div>
        ) : (
          listing.pickupNotes && (
            <p className="mt-3 line-clamp-1 rounded-lg bg-cream px-2.5 py-1.5 text-[11px] text-ink/70">
              Pickup: {listing.pickupNotes}
            </p>
          )
        )}

        <div className="mt-auto space-y-1.5 border-t border-line/70 pt-3.5 text-xs text-ink/70">
          <div className="flex items-center gap-1.5 pt-1">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-amberink" />
            <span className="truncate">
              {listing.locationArea}, {listing.locationCity}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-semibold text-forest">
              <Package className="h-3.5 w-3.5" />
              {listing.quantityAvailable} / {listing.quantityTotal} {listing.unit} left
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] text-ink/55">
              <Calendar className="h-3 w-3" />
              {new Date(listing.createdAt).toLocaleDateString()}
            </span>
          </div>
        </div>

        <div className="mt-4 flex gap-2 pt-1">
          <Link
            to={`/donations/${listing.id}`}
            className={`flex-1 justify-center text-center text-xs ${
              isAvailable ? 'btn-primary py-2.5' : 'btn-secondary py-2.5'
            }`}
          >
            {isAvailable ? 'Request Donation' : 'View Details'}
          </Link>
          {onPreview && (
            <button
              type="button"
              onClick={() => onPreview(listing)}
              className="btn-secondary px-3 py-2.5 text-xs"
            >
              Preview
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
