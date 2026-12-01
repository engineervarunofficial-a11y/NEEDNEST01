import React, { useEffect } from 'react';
import { Loader2, Inbox, AlertCircle, X, HelpCircle } from 'lucide-react';

export function LoadingState({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-line bg-paper py-14 text-center">
      <Loader2 className="h-7 w-7 animate-spin text-forest" />
      <p className="mt-3 text-sm text-ink/70">{label}</p>
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="card-surface overflow-hidden">
      <div className="skeleton-shimmer h-48 w-full rounded-none" />
      <div className="space-y-3 p-5">
        <div className="flex items-center justify-between">
          <div className="skeleton-shimmer h-3 w-20" />
          <div className="skeleton-shimmer h-5 w-20 rounded-full" />
        </div>
        <div className="skeleton-shimmer h-5 w-4/5" />
        <div className="skeleton-shimmer h-3.5 w-full" />
        <div className="skeleton-shimmer h-3.5 w-2/3" />
        <div className="border-t border-line/70 pt-3">
          <div className="skeleton-shimmer h-3 w-1/2" />
          <div className="mt-2 flex justify-between">
            <div className="skeleton-shimmer h-3 w-24" />
            <div className="skeleton-shimmer h-3 w-16" />
          </div>
        </div>
        <div className="skeleton-shimmer h-9 w-full rounded-xl" />
      </div>
    </div>
  );
}

export function SkeletonGrid({ count = 8, cols = 'sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' }) {
  return (
    <div className={`grid gap-6 ${cols}`} aria-busy="true" aria-label="Loading items">
      {Array.from({ length: count }).map((_, idx) => (
        <SkeletonCard key={idx} />
      ))}
    </div>
  );
}

export function SkeletonDashboard() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="card-surface p-5">
            <div className="skeleton-shimmer h-4 w-4 rounded" />
            <div className="skeleton-shimmer mt-3 h-7 w-16" />
            <div className="skeleton-shimmer mt-2 h-3 w-24" />
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card-surface p-6 space-y-4">
          <div className="skeleton-shimmer h-6 w-48" />
          <div className="skeleton-shimmer h-28 w-full" />
          <div className="skeleton-shimmer h-20 w-full" />
        </div>
        <div className="card-surface p-6 space-y-4">
          <div className="skeleton-shimmer h-6 w-44" />
          <div className="skeleton-shimmer h-14 w-full" />
          <div className="skeleton-shimmer h-14 w-full" />
          <div className="skeleton-shimmer h-14 w-full" />
        </div>
      </div>
    </div>
  );
}

export function EmptyState({ title = 'Nothing here yet', description = '', action = null }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-cream/70 px-6 py-14 text-center">
      <div className="grid h-12 w-12 place-items-center rounded-full bg-mint text-forest">
        <Inbox className="h-6 w-6" />
      </div>
      <h3 className="mt-4 font-serif text-xl font-medium text-darkgreen">{title}</h3>
      {description && <p className="mt-1.5 max-w-md text-xs leading-relaxed text-ink/70">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorBanner({ message }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-900"
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
      <span>{message}</span>
    </div>
  );
}

const STATUS_STYLES = {
  AVAILABLE: 'bg-mint text-darkgreen',
  PARTIALLY_CLAIMED: 'bg-amber-100 text-amber-900',
  COMPLETED: 'bg-emerald-100 text-emerald-900',
  FLAGGED: 'bg-red-100 text-red-900',
  REMOVED: 'bg-gray-200 text-gray-700',
  PENDING: 'bg-amber-100 text-amber-900',
  ACCEPTED: 'bg-sky-100 text-sky-900',
  PICKUP_COORDINATION: 'bg-indigo-100 text-indigo-900',
  SCHEDULED: 'bg-mint text-darkgreen',
  REJECTED: 'bg-red-100 text-red-900',
  CANCELLED: 'bg-gray-200 text-gray-700',
  VERIFIED: 'bg-mint text-darkgreen',
  GREEN: 'bg-mint text-darkgreen',
  YELLOW: 'bg-amber-100 text-amber-900',
  RED: 'bg-red-100 text-red-900',
  APPROVED: 'bg-emerald-100 text-emerald-900',
  OPEN: 'bg-amber-100 text-amber-900',
  RESOLVED: 'bg-mint text-darkgreen',
  DISMISSED: 'bg-gray-200 text-gray-700',
};

export function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || 'bg-cream text-ink';
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${style}`}
    >
      {String(status || '').replace(/_/g, ' ')}
    </span>
  );
}

const CATEGORY_MAP = {
  food: { label: 'Food & Groceries', cls: 'bg-[#E5EFE7] text-darkgreen' },
  clothing: { label: 'Clothing', cls: 'bg-[#F4E9DE] text-darkgreen' },
  books: { label: 'Books & Education', cls: 'bg-[#EBECE2] text-darkgreen' },
  furniture: { label: 'Furniture & Home', cls: 'bg-[#EFE6DA] text-darkgreen' },
  essentials: { label: 'Daily Essentials', cls: 'bg-mint text-darkgreen' },
};

export function CategoryLabel({ slug }) {
  const info = CATEGORY_MAP[slug] || { label: slug, cls: 'bg-cream text-ink' };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${info.cls}`}
    >
      {info.label}
    </span>
  );
}

export function Tooltip({ text, children }) {
  return (
    <span className="group relative inline-flex items-center gap-1">
      {children}
      <button
        type="button"
        aria-label={text}
        className="inline-flex h-4 w-4 items-center justify-center rounded-full text-ink/45 transition hover:text-forest focus:text-forest"
      >
        <HelpCircle className="h-3.5 w-3.5" />
      </button>
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 hidden w-56 -translate-x-1/2 rounded-xl border border-line bg-darkgreen px-3 py-2 text-[11px] font-normal leading-snug text-cream shadow-soft group-hover:block group-focus-within:block"
      >
        {text}
      </span>
    </span>
  );
}

export function Modal({ open, onClose, title, children, maxWidth = 'max-w-2xl' }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-darkgreen/55 p-4 backdrop-blur-sm animate-fade-in-up"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`relative max-h-[90vh] w-full ${maxWidth} overflow-y-auto rounded-3xl border border-line bg-paper p-6 shadow-lift sm:p-7`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line pb-4">
          <h2 className="font-serif text-2xl font-medium text-darkgreen">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-full border border-line p-2 text-ink/60 transition hover:bg-cream hover:text-forest"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-5">{children}</div>
      </div>
    </div>
  );
}
