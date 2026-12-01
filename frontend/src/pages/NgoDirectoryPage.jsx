import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  ShieldCheck,
  MapPin,
  Building2,
  ArrowUpRight,
  Mail,
  Phone,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { SkeletonGrid, EmptyState, ErrorBanner, StatusBadge } from '../components/UIState';
import { SafeEditorialImage, CATEGORY_IMAGES } from '../components/Illustrations';

export default function NgoDirectoryPage() {
  const [q, setQ] = useState('');
  const [city, setCity] = useState('');
  const [category, setCategory] = useState('');
  const [ngos, setNgos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNgos = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (city.trim()) params.set('city', city.trim());
      if (category) params.set('category', category);
      params.set('verifiedOnly', 'true');
      const res = await apiFetch(`/api/ngos?${params.toString()}`);
      setNgos(res.ngos || []);
    } catch (err) {
      setError(err.message || 'Unable to load NGO directory.');
    } finally {
      setLoading(false);
    }
  }, [q, city, category]);

  useEffect(() => {
    loadNgos();
  }, [loadNgos]);

  return (
    <div className="bg-cream/35">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Banner */}
        <div className="grid gap-6 overflow-hidden rounded-3xl border border-line bg-paper p-6 shadow-card sm:p-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[2px] text-amberink">
              Trusted Community Partners
            </p>
            <h1 className="mt-2 font-serif text-3xl font-medium text-darkgreen sm:text-4xl">
              Verified NGO Directory
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink/75">
              Organisations display a Verified NGO badge only after a human administrator inspects and approves their registration documents. Seeded demo organisations are clearly marked.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link to="/auth?mode=register&role=NGO" className="btn-primary text-xs">
                <Building2 className="h-3.5 w-3.5" />
                Register an NGO
              </Link>
              <Link to="/donate" className="btn-secondary text-xs">
                Donate to Partner Needs
              </Link>
            </div>
          </div>

          <div className="hidden aspect-[16/10] overflow-hidden rounded-2xl border border-line bg-mint/40 lg:block">
            <SafeEditorialImage
              src={CATEGORY_IMAGES.ngos}
              fallbackCategory="essentials"
              alt="Community NGO volunteers loading donation boxes"
              className="h-full w-full object-cover"
            />
          </div>
        </div>

        {/* Filter Bar */}
        <div className="mt-6 grid gap-3 rounded-2xl border border-line bg-paper p-4 shadow-card md:grid-cols-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-ink/40" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search NGO name or cause..."
              className="input-field pl-9"
            />
          </div>
          <div className="relative">
            <MapPin className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-ink/40" />
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Filter by city or locality (e.g. Mumbai)"
              className="input-field pl-9"
            />
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter by accepted category"
            className="input-field"
          >
            <option value="">All Accepted Causes / Categories</option>
            <option value="food">Food &amp; Groceries</option>
            <option value="clothing">Clothing</option>
            <option value="books">Books &amp; Education</option>
            <option value="furniture">Furniture &amp; Home</option>
            <option value="essentials">Daily Essentials</option>
          </select>
        </div>

        <div className="mt-8">
          <ErrorBanner message={error} />
          {loading ? (
            <SkeletonGrid count={4} cols="md:grid-cols-2" />
          ) : ngos.length === 0 ? (
            <EmptyState
              title="No matching verified NGOs"
              description="Try a different city or category filter, or register a new organisation."
            />
          ) : (
            <div className="grid gap-6 md:grid-cols-2">
              {ngos.map((ngo) => (
                <article
                  key={ngo.id}
                  className="card-surface flex flex-col justify-between p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-lift"
                >
                  <div>
                    <div className="flex items-start gap-4">
                      <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-forest to-freshgreen font-serif text-2xl text-white shadow-sm">
                        {ngo.name.charAt(0)}
                      </div>
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {ngo.isVerified ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-mint px-2.5 py-0.5 text-[10px] font-bold text-darkgreen">
                              <ShieldCheck className="h-3 w-3 text-forest" />
                              VERIFIED NGO
                            </span>
                          ) : (
                            <StatusBadge status={ngo.verificationStatus} />
                          )}
                          {ngo.isDemo && (
                            <span className="rounded-full bg-cream px-2.5 py-0.5 text-[10px] font-semibold text-ink/65">
                              DEMO DATA
                            </span>
                          )}
                        </div>
                        <h2 className="mt-1.5 font-serif text-2xl font-medium text-darkgreen">
                          {ngo.name}
                        </h2>
                        <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-ink/65">
                          <MapPin className="h-3.5 w-3.5 text-amberink" />
                          {ngo.city} · Serves {ngo.areasServed.slice(0, 3).join(', ')}
                        </p>
                      </div>
                    </div>

                    <p className="mt-4 text-xs leading-relaxed text-ink/75">{ngo.description}</p>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {ngo.acceptedCategories.map((cat) => (
                        <span
                          key={cat}
                          className="rounded-full border border-line bg-cream px-2.5 py-0.5 text-[10px] font-semibold uppercase text-forest"
                        >
                          {cat}
                        </span>
                      ))}
                    </div>

                    <div className="mt-4 grid gap-2 rounded-2xl bg-cream/70 p-3.5 text-[11px] text-ink/75 sm:grid-cols-2">
                      <span className="flex items-center gap-1.5 truncate">
                        <Mail className="h-3.5 w-3.5 shrink-0 text-amberink" />
                        {ngo.email}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5 shrink-0 text-amberink" />
                        {ngo.phone}
                      </span>
                      {ngo.operatingHours && (
                        <span className="col-span-2 flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 shrink-0 text-forest" />
                          {ngo.operatingHours}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-line pt-4 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-forest">
                      <CheckCircle2 className="h-3.5 w-3.5 text-freshgreen" />
                      {ngo.impactStats?.completedCollections || 0} completed collections
                    </span>
                    <Link
                      to={`/ngos/${ngo.id}`}
                      className="btn-primary py-2 px-4 text-xs"
                    >
                      View Profile
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
