import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  SlidersHorizontal,
  Plus,
  ShieldAlert,
  Utensils,
  Sparkles,
  Shirt,
  BookOpen,
  Armchair,
  Package,
  LayoutGrid,
  MapPin,
  X,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import DonationCard from '../components/DonationCard';
import DonationPreviewModal from '../components/DonationPreviewModal';
import { SkeletonGrid, EmptyState, ErrorBanner } from '../components/UIState';

const CATEGORY_PILLS = [
  { slug: '', label: 'All Items', icon: LayoutGrid },
  { slug: 'food', label: 'Food & Groceries', icon: Utensils },
  { slug: 'clothing', label: 'Clothing', icon: Shirt },
  { slug: 'books', label: 'Books & Education', icon: BookOpen },
  { slug: 'furniture', label: 'Furniture & Home', icon: Armchair },
  { slug: 'essentials', label: 'Daily Essentials', icon: Package },
];

const BASE_SUGGESTIONS = [
  'Winter blankets',
  'NCERT textbooks',
  'Wheat flour & dal',
  'Study desk',
  'Hygiene kits',
  'Storybooks',
];

export default function MarketplacePage({ mode = 'all' }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(
    mode === 'food' ? 'food' : searchParams.get('category') || ''
  );
  const [city, setCity] = useState(searchParams.get('city') || '');
  const [condition, setCondition] = useState(searchParams.get('condition') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest');
  const [page, setPage] = useState(1);

  const [listings, setListings] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [previewListing, setPreviewListing] = useState(null);
  const searchWrapRef = useRef(null);

  useEffect(() => {
    if (mode === 'food') {
      setCategory('food');
    } else if (mode === 'non-food' && category === 'food') {
      setCategory('');
    }
  }, [mode, category]);

  useEffect(() => {
    const onDocClick = (e) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const loadListings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (category) params.set('category', category);
      else if (mode === 'food') params.set('group', 'food');
      else if (mode === 'non-food') params.set('group', 'non-food');
      if (city.trim()) params.set('city', city.trim());
      if (condition) params.set('condition', condition);
      params.set('sort', sort);
      params.set('page', String(page));
      params.set('limit', '12');

      const res = await apiFetch(`/api/listings?${params.toString()}`);
      let fetched = res.listings || [];

      if (sort === 'nearest' && (city.trim() || user?.profile?.city)) {
        const targetCity = (city.trim() || user?.profile?.city || '').toLowerCase();
        fetched = [...fetched].sort((a, b) => {
          const aMatch = (a.locationCity || '').toLowerCase().includes(targetCity) ? 0 : 1;
          const bMatch = (b.locationCity || '').toLowerCase().includes(targetCity) ? 0 : 1;
          return aMatch - bMatch;
        });
      }

      setListings(fetched);
      setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err.message || 'Unable to load donations.');
    } finally {
      setLoading(false);
    }
  }, [q, category, city, condition, sort, page, mode, user?.profile?.city]);

  useEffect(() => {
    loadListings();
  }, [loadListings]);

  const suggestions = useMemo(() => {
    const liveTitles = listings.map((l) => l.title).slice(0, 6);
    const pool = Array.from(new Set([...liveTitles, ...BASE_SUGGESTIONS]));
    if (!q.trim()) return pool.slice(0, 5);
    const term = q.trim().toLowerCase();
    return pool.filter((s) => s.toLowerCase().includes(term)).slice(0, 5);
  }, [listings, q]);

  const handleToggleSave = async (listingId) => {
    if (!user) {
      showToast('Please sign in to save favourite listings.', 'info');
      return;
    }
    try {
      const res = await apiFetch(`/api/listings/${listingId}/save`, { method: 'POST' });
      setListings((prev) =>
        prev.map((item) => (item.id === listingId ? { ...item, isSaved: res.saved } : item))
      );
      if (previewListing?.id === listingId) {
        setPreviewListing((prev) => (prev ? { ...prev, isSaved: res.saved } : prev));
      }
      showToast(res.saved ? 'Saved to favourites.' : 'Removed from saved items.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const resetFilters = () => {
    setQ('');
    setCity('');
    setCondition('');
    setSort('newest');
    setPage(1);
    if (mode !== 'food') setCategory('');
    setSearchParams({});
  };

  const heading =
    mode === 'food'
      ? 'Food & Groceries Marketplace'
      : mode === 'non-food'
      ? 'Non-Food Donation Marketplace'
      : 'Explore All Donations';

  const subtitle =
    mode === 'food'
      ? 'Sealed pantry staples, grains, and fresh produce shared with expiry transparency and safety reminders.'
      : mode === 'non-food'
      ? 'Clothing, school books, furniture, and daily essentials ready for community reuse.'
      : 'Browse verified community donations by category, condition, and locality.';

  const visiblePills =
    mode === 'food'
      ? CATEGORY_PILLS.filter((p) => p.slug === 'food')
      : mode === 'non-food'
      ? CATEGORY_PILLS.filter((p) => p.slug !== 'food')
      : CATEGORY_PILLS;

  return (
    <div className="bg-cream/35">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Header & Mode Switcher */}
        <div className="rounded-3xl border border-line bg-gradient-to-br from-paper via-cream/80 to-mint/45 p-6 shadow-card sm:p-8">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[2px] text-amberink">
                {mode === 'food'
                  ? 'Perishables & Pantry Staples'
                  : mode === 'non-food'
                  ? 'Reusable Essentials'
                  : 'Community Donation Marketplace'}
              </p>
              <h1 className="mt-2 font-serif text-3xl font-medium text-darkgreen sm:text-4xl">
                {heading}
              </h1>
              <p className="mt-1.5 max-w-2xl text-sm text-ink/75">{subtitle}</p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Link to="/assistant" className="btn-secondary py-2.5 text-xs">
                <Sparkles className="h-3.5 w-3.5 text-amberink" />
                Smart Match AI
              </Link>
              <Link
                to={mode === 'food' ? '/donate?category=food' : '/donate'}
                className="btn-primary py-2.5 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                Start Donating
              </Link>
            </div>
          </div>

          {/* Marketplace View Switcher */}
          <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-line/70 pt-5">
            <Link
              to="/explore"
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                mode === 'all'
                  ? 'bg-forest text-white shadow-sm'
                  : 'border border-line bg-paper text-ink/75 hover:border-forest/40'
              }`}
            >
              All Donations
            </Link>
            <Link
              to="/marketplace/food"
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                mode === 'food'
                  ? 'bg-forest text-white shadow-sm'
                  : 'border border-line bg-paper text-ink/75 hover:border-forest/40'
              }`}
            >
              <Utensils className="h-3.5 w-3.5 text-amberink" />
              Food &amp; Safety Screened
            </Link>
            <Link
              to="/marketplace/non-food"
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                mode === 'non-food'
                  ? 'bg-forest text-white shadow-sm'
                  : 'border border-line bg-paper text-ink/75 hover:border-forest/40'
              }`}
            >
              <Package className="h-3.5 w-3.5 text-freshgreen" />
              Non-Food Essentials
            </Link>
          </div>
        </div>

        {(mode === 'food' || category === 'food') && (
          <div className="mt-5 flex items-start gap-3 rounded-2xl border border-orange/45 bg-amber-50/80 p-4 text-xs text-amber-950">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amberink" />
            <div>
              <p className="flex items-center gap-1.5 font-semibold">
                <Utensils className="h-3.5 w-3.5" /> Food Donation Transparency &amp; Safety Notice
              </p>
              <p className="mt-1 leading-relaxed text-amber-900">
                NEEDNEST blocks expired food listings and displays shelf-life, packaging, and storage notes on every food card. Automated screening never certifies food as safe—always inspect seals and freshness at pickup.
              </p>
            </div>
          </div>
        )}

        {/* Category Filter Pills */}
        {visiblePills.length > 1 && (
          <div className="mt-6 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Donation categories">
            {visiblePills.map((pill) => {
              const Icon = pill.icon;
              const active = category === pill.slug;
              return (
                <button
                  key={pill.slug || 'all'}
                  type="button"
                  onClick={() => {
                    setCategory(pill.slug);
                    setPage(1);
                  }}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-2xl border px-4 py-2.5 text-xs font-semibold transition-all ${
                    active
                      ? 'border-forest bg-forest text-white shadow-sm'
                      : 'border-line bg-paper text-ink/80 hover:border-freshgreen hover:bg-mint/30'
                  }`}
                >
                  <Icon className={`h-3.5 w-3.5 ${active ? 'text-orange' : 'text-forest'}`} />
                  {pill.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Search & Filters */}
        <div className="mt-4 rounded-2xl border border-line bg-paper p-4 shadow-card">
          <div className="grid gap-3 md:grid-cols-12">
            <div className="relative md:col-span-5" ref={searchWrapRef}>
              <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-ink/40" />
              <input
                value={q}
                onFocus={() => setShowSuggestions(true)}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(1);
                  setShowSuggestions(true);
                }}
                placeholder="Search donations (e.g. blankets, wheat, textbooks)..."
                className="input-field pl-10 pr-8"
              />
              {q && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setQ('')}
                  className="absolute right-2.5 top-2.5 rounded-full p-1 text-ink/40 hover:bg-cream hover:text-ink"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}

              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute left-0 right-0 top-full z-20 mt-1.5 rounded-2xl border border-line bg-paper p-2 shadow-lift">
                  <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-ink/50">
                    Suggested Searches
                  </p>
                  {suggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setQ(s);
                        setPage(1);
                        setShowSuggestions(false);
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs text-ink transition hover:bg-cream"
                    >
                      <Search className="h-3 w-3 text-amberink" />
                      <span className="truncate">{s}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="relative md:col-span-3">
              <MapPin className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-ink/40" />
              <input
                value={city}
                onChange={(e) => {
                  setCity(e.target.value);
                  setPage(1);
                }}
                placeholder="City or area (e.g. Bengaluru)"
                className="input-field pl-9"
              />
            </div>

            <div className="md:col-span-2">
              <select
                value={condition}
                onChange={(e) => {
                  setCondition(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by condition"
                className="input-field"
              >
                <option value="">Any Condition</option>
                <option value="Like new">Like new</option>
                <option value="Good">Good</option>
                <option value="Usable">Usable</option>
                <option value="Sealed & Unopened">Sealed &amp; Unopened</option>
                <option value="Fresh Produce">Fresh Produce</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                aria-label="Sort listings"
                className="input-field"
              >
                <option value="newest">Sort: Newest</option>
                <option value="nearest">Sort: Nearest</option>
                <option value="category">Sort: Category</option>
                <option value="quantity">Sort: Most Qty</option>
                <option value="oldest">Sort: Oldest</option>
              </select>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line/60 pt-3 text-xs text-ink/65">
            <span className="inline-flex items-center gap-1.5">
              <SlidersHorizontal className="h-3.5 w-3.5 text-forest" />
              Showing <strong>{listings.length}</strong> of <strong>{pagination.total}</strong> matching donation(s)
            </span>
            {(q || city || condition || (mode !== 'food' && category)) && (
              <button
                type="button"
                onClick={resetFilters}
                className="font-semibold text-forest transition hover:text-amberink"
              >
                Clear all filters
              </button>
            )}
          </div>
        </div>

        {/* Results */}
        <div className="mt-8">
          <ErrorBanner message={error} />
          {loading ? (
            <SkeletonGrid count={8} />
          ) : listings.length === 0 ? (
            <EmptyState
              title="No matching donations found"
              description="Try clearing a filter or be the first to donate in this category."
              action={
                <div className="flex flex-wrap justify-center gap-3">
                  <button onClick={resetFilters} className="btn-secondary text-xs">
                    Reset Filters
                  </button>
                  <Link to="/donate" className="btn-primary text-xs">
                    Start Donating
                  </Link>
                </div>
              }
            />
          ) : (
            <>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {listings.map((item) => (
                  <DonationCard
                    key={item.id}
                    listing={item}
                    onToggleSave={handleToggleSave}
                    onPreview={setPreviewListing}
                  />
                ))}
              </div>

              {pagination.totalPages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-3">
                  <button
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                    className="btn-secondary py-2 text-xs"
                  >
                    Previous
                  </button>
                  <span className="text-xs font-medium text-ink/70">
                    Page {pagination.page} of {pagination.totalPages}
                  </span>
                  <button
                    disabled={page >= pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="btn-secondary py-2 text-xs"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <DonationPreviewModal
        listing={previewListing}
        open={Boolean(previewListing)}
        onClose={() => setPreviewListing(null)}
        onToggleSave={handleToggleSave}
      />
    </div>
  );
}
