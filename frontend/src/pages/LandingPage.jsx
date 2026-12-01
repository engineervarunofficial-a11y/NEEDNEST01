import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  ArrowDown,
  Recycle,
  Heart,
  Sparkles,
  Utensils,
  Shirt,
  BookOpen,
  Armchair,
  Package,
  ShieldCheck,
  Building2,
  ChevronDown,
  Phone,
  Mail,
  Users,
  CheckCircle2,
  Leaf,
  MapPin,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import DonationCard from '../components/DonationCard';
import DonationPreviewModal from '../components/DonationPreviewModal';
import { Reveal, AnimatedCounter } from '../components/MotionPrimitives';
import { SafeEditorialImage, CATEGORY_IMAGES } from '../components/Illustrations';
import {
  HowItWorksSection,
  ImpactJourneySection,
  GiveBackCalculatorSection,
  DonationStoriesSection,
  CommunityWallSection,
} from '../components/SpecialSections';

const FAQS = [
  {
    q: 'Is NEEDNEST an e-commerce store?',
    a: 'No. NEEDNEST is a zero-cost community redistribution platform. Items are donated freely to individuals and verified NGOs rather than bought or sold.',
  },
  {
    q: 'How are NGOs verified on NEEDNEST?',
    a: 'Every organisation submits its registration number and verification documents. Accounts remain Pending until a human administrator reviews and verifies them.',
  },
  {
    q: 'What food items are allowed and how is safety handled?',
    a: 'Sealed staples, dry grains, and non-expired produce with clear storage details are allowed. Expired food is blocked automatically, and high-risk items are flagged for manual review. Automated AI tools never certify food as safe.',
  },
  {
    q: 'How do pickups get confirmed?',
    a: 'After a recipient requests an item and the donor accepts, both sides coordinate a date and time window. A pickup is only marked Scheduled once both parties confirm.',
  },
];

const VISUAL_CATEGORIES = [
  {
    slug: 'food',
    to: '/marketplace/food',
    icon: Utensils,
    badge: 'Safety Screened',
    title: 'Food & Groceries',
    desc: 'Sealed pantry staples, dry grains, and fresh produce shared with expiry dates and storage notes.',
    img: CATEGORY_IMAGES.food,
  },
  {
    slug: 'clothing',
    to: '/marketplace/non-food?category=clothing',
    icon: Shirt,
    badge: 'Warmth & Wear',
    title: 'Clothing',
    desc: 'Freshly laundered jackets, cozy blankets, everyday wear, and shoes ready for another season.',
    img: CATEGORY_IMAGES.clothing,
  },
  {
    slug: 'books',
    to: '/marketplace/non-food?category=books',
    icon: BookOpen,
    badge: 'Learning Access',
    title: 'Books & Education',
    desc: 'School textbooks, college guides, storybooks, notebooks, and stationery for learners.',
    img: CATEGORY_IMAGES.books,
  },
  {
    slug: 'furniture',
    to: '/marketplace/non-food?category=furniture',
    icon: Armchair,
    badge: 'Home & Study',
    title: 'Furniture & Home',
    desc: 'Sturdy study desks, chairs, shelves, and working household items with clear pickup sizing.',
    img: CATEGORY_IMAGES.furniture,
  },
  {
    slug: 'essentials',
    to: '/marketplace/non-food?category=essentials',
    icon: Package,
    badge: 'Everyday Care',
    title: 'Daily Essentials',
    desc: 'Sealed family hygiene kits, personal care supplies, towels, and daily household necessities.',
    img: CATEGORY_IMAGES.essentials,
  },
  {
    slug: 'ngos',
    to: '/ngos',
    icon: Building2,
    badge: 'Human Verified',
    title: 'NGO Partnerships',
    desc: 'Admin-verified community organisations coordinating bulk collections and neighbourhood distribution.',
    img: CATEGORY_IMAGES.ngos,
  },
];

export default function LandingPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [openFaq, setOpenFaq] = useState(0);
  const [previewListing, setPreviewListing] = useState(null);

  useEffect(() => {
    setLoading(true);
    apiFetch('/api/public/overview')
      .then(setOverview)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const stats = overview?.stats || {
    totalListings: 0,
    availableListings: 0,
    completedHandovers: 0,
    verifiedNgosCount: 0,
    totalUsers: 0,
    communitiesHelped: 0,
  };

  const hasAnyLiveData =
    (stats.totalListings || 0) > 0 ||
    (stats.verifiedNgosCount || 0) > 0 ||
    (stats.completedHandovers || 0) > 0;

  const hasDemoItems = (overview?.featuredListings || []).some((l) => l.isDemo);

  const handleToggleSave = async (listingId) => {
    if (!user) {
      showToast('Please sign in to save favourite donations.', 'info');
      return;
    }
    try {
      const res = await apiFetch(`/api/listings/${listingId}/save`, { method: 'POST' });
      setOverview((prev) =>
        prev
          ? {
              ...prev,
              featuredListings: (prev.featuredListings || []).map((item) =>
                item.id === listingId ? { ...item, isSaved: res.saved } : item
              ),
            }
          : prev
      );
      if (previewListing?.id === listingId) {
        setPreviewListing((prev) => (prev ? { ...prev, isSaved: res.saved } : prev));
      }
      showToast(res.saved ? 'Saved to favourites.' : 'Removed from saved.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="overflow-x-hidden">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-cream via-paper to-mint/45 px-6 py-14 sm:px-10 lg:py-22">
        {/* Decorative floating shapes */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-mint/60 blur-3xl animate-float-slow"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-0 h-96 w-96 rounded-full bg-orange/20 blur-3xl animate-float-reverse"
        />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[1.06fr_0.94fr]">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-freshgreen/40 bg-paper/90 px-3.5 py-1.5 text-[11px] font-semibold text-forest shadow-sm">
              <Leaf className="h-3.5 w-3.5 text-amberink" />
              <span>Community Redistribution · Verified NGO Network</span>
            </div>

            <h1 className="mt-6 font-serif text-5xl font-medium leading-[1.05] tracking-tight text-darkgreen sm:text-6xl lg:text-[4.25rem]">
              Give More. Waste Less.
            </h1>

            <p className="mt-5 max-w-xl font-serif text-xl italic text-forest/90 sm:text-2xl">
              What you don&apos;t need could be everything to someone else.
            </p>

            <p className="mt-4 max-w-lg text-sm leading-relaxed text-ink/75 sm:text-base">
              NEEDNEST connects generous neighbours, local communities, and admin-verified NGOs so good food, warm clothes, books, and essentials reach the people who need them most.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link to="/explore" className="btn-primary px-6 py-3.5 text-sm">
                Explore Donations
                <ArrowUpRight className="h-4 w-4" />
              </Link>
              <Link to="/donate" className="btn-accent px-6 py-3.5 text-sm">
                Start Donating
                <ArrowUpRight className="h-4 w-4" />
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-forest transition hover:bg-mint/40"
              >
                How It Works
                <ArrowDown className="h-4 w-4" />
              </a>
            </div>

            <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-ink/70">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-freshgreen" /> Zero-cost sharing
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-forest" /> Human-verified NGOs
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-amberink" /> Food safety screening
              </span>
            </div>
          </div>

          {/* Editorial Photography Composition */}
          <div className="relative mx-auto w-full max-w-[520px]">
            <div className="relative aspect-[4/4.2] overflow-hidden rounded-[2rem] rounded-tl-[5rem] border border-white/80 bg-mint/40 shadow-lift">
              <SafeEditorialImage
                src={CATEGORY_IMAGES.hero}
                fallbackCategory="essentials"
                alt="Volunteers organizing community donations at NEEDNEST hub"
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-darkgreen/45 via-transparent to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-3">
                <div className="rounded-2xl border border-white/30 bg-paper/95 px-4 py-3 shadow-soft backdrop-blur-md">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-amberink">
                    Live Community Hub
                  </p>
                  <p className="mt-0.5 font-serif text-sm font-medium text-darkgreen">
                    {stats.availableListings} items ready for pickup right now
                  </p>
                </div>
              </div>
            </div>

            {/* Floating decorative card */}
            <div className="animate-float-slow absolute -left-4 top-8 hidden rounded-2xl border border-line bg-paper/95 px-4 py-3 shadow-soft backdrop-blur sm:flex sm:items-center sm:gap-3">
              <div className="grid h-9 w-9 place-items-center rounded-xl bg-mint text-forest">
                <Recycle className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-darkgreen">Pass It Forward</p>
                <p className="text-[11px] text-ink/65">Direct &amp; NGO pickups</p>
              </div>
            </div>

            <div className="animate-float-reverse absolute -right-3 bottom-24 hidden rounded-2xl border border-line bg-paper/95 px-4 py-3 shadow-soft backdrop-blur sm:flex sm:items-center sm:gap-2.5">
              <Heart className="h-4 w-4 fill-orange text-orange" />
              <span className="text-xs font-semibold text-darkgreen">
                {stats.verifiedNgosCount} Verified NGOs
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Subtle Brand Ribbon */}
      <div className="border-y border-darkgreen/15 bg-forest px-4 py-3.5 text-center text-[11px] font-semibold uppercase tracking-[2.4px] text-cream">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-evenly gap-4">
          <span>Give With Purpose</span>
          <span className="text-orange">·</span>
          <span>Reuse With Care</span>
          <span className="text-orange">·</span>
          <span>Verified Local Impact</span>
          <span className="text-orange">·</span>
          <span>Zero Commercial Resale</span>
        </div>
      </div>

      {/* Live Impact Counters Section */}
      <section className="border-b border-line bg-paper px-6 py-14 sm:px-10">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[2px] text-amberink">
                Real-Time Platform Metrics
              </p>
              <h2 className="mt-1 font-serif text-2xl font-medium text-darkgreen sm:text-3xl">
                Community impact from live records
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-cream px-3 py-1 text-[11px] font-medium text-ink/75">
              <span className="h-2 w-2 rounded-full bg-freshgreen" />
              {loading
                ? 'Loading live database totals...'
                : !hasAnyLiveData
                ? 'No live records yet — start the first donation'
                : hasDemoItems
                ? 'Live database counts (includes clearly labelled demo seed data)'
                : 'Live database totals'}
            </span>
          </div>

          <div className="mt-7 grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
            {[
              {
                label: 'Items Donated',
                val: stats.totalListings ?? stats.availableListings ?? 0,
                note: `${stats.availableListings ?? 0} currently available`,
                icon: Package,
                tint: 'bg-cream',
              },
              {
                label: 'NGOs Connected',
                val: stats.verifiedNgosCount ?? 0,
                note: 'Human-verified organisations',
                icon: Building2,
                tint: 'bg-mint/45',
              },
              {
                label: 'Successful Requests',
                val: stats.completedHandovers ?? 0,
                note: 'Confirmed completed handovers',
                icon: CheckCircle2,
                tint: 'bg-cream',
              },
              {
                label: 'Communities Helped',
                val: stats.communitiesHelped || stats.totalUsers || 0,
                note: stats.communitiesHelped ? 'Active cities & neighbourhoods' : 'Registered community members',
                icon: MapPin,
                tint: 'bg-mint/45',
              },
            ].map((item, idx) => {
              const CardIcon = item.icon;
              return (
                <Reveal key={item.label} delay={idx * 75}>
                  <div className={`rounded-2xl border border-line ${item.tint} p-5 transition hover:border-freshgreen`}>
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-ink/65">
                        {item.label}
                      </p>
                      <CardIcon className="h-4 w-4 text-forest" />
                    </div>
                    <p className="mt-3 font-serif text-3xl font-medium text-forest sm:text-4xl">
                      <AnimatedCounter value={item.val} />
                    </p>
                    <p className="mt-1.5 text-xs text-ink/65">{item.note}</p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Visual Sections for Food, Clothing, Books, Furniture, Essentials & NGO Partnerships */}
      <section className="bg-cream/65 px-6 py-20 sm:px-10">
        <div className="mx-auto max-w-7xl">
          <Reveal>
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[2px] text-amberink">
                  Donation Categories & Partnerships
                </p>
                <h2 className="mt-2 font-serif text-3xl font-medium text-darkgreen sm:text-5xl">
                  Thoughtful channels for every item.
                </h2>
              </div>
              <Link to="/explore" className="btn-secondary text-xs">
                Browse All Donations
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </Reveal>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {VISUAL_CATEGORIES.map((cat, idx) => {
              const CatIcon = cat.icon;
              return (
                <Reveal key={cat.slug} delay={idx * 70}>
                  <Link
                    to={cat.to}
                    className="card-surface group flex h-full flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-lift"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-mint/40">
                      <SafeEditorialImage
                        src={cat.img}
                        fallbackCategory={cat.slug === 'ngos' ? 'essentials' : cat.slug}
                        alt={cat.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <span className="absolute left-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-full bg-paper/95 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-forest shadow-sm">
                        <CatIcon className="h-3.5 w-3.5 text-amberink" />
                        {cat.badge}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-6">
                      <div>
                        <h3 className="font-serif text-2xl font-medium text-darkgreen group-hover:text-forest">
                          {cat.title}
                        </h3>
                        <p className="mt-2 text-xs leading-relaxed text-ink/75">{cat.desc}</p>
                      </div>
                      <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-forest group-hover:text-amberink">
                        Explore {cat.title}
                        <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </span>
                    </div>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured Live Donations from DB */}
      <section className="bg-paper px-6 py-20 sm:px-10">
        <div className="mx-auto max-w-7xl">
          <Reveal>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[2px] text-amberink">
                  Live Marketplace Preview
                </p>
                <h2 className="mt-2 font-serif text-3xl font-medium text-darkgreen sm:text-4xl">
                  Featured donations ready for pickup
                </h2>
              </div>
              <Link to="/explore" className="btn-primary text-xs">
                View Full Marketplace
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </Reveal>

          {overview?.featuredListings?.length ? (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {overview.featuredListings.map((listing) => (
                <DonationCard
                  key={listing.id}
                  listing={listing}
                  onToggleSave={handleToggleSave}
                  onPreview={setPreviewListing}
                />
              ))}
            </div>
          ) : (
            <div className="mt-8 rounded-2xl border border-dashed border-line bg-cream/60 p-10 text-center">
              <p className="font-serif text-xl text-darkgreen">
                {loading ? 'Loading live donations...' : 'No active listings at this moment'}
              </p>
              <p className="mt-1 text-xs text-ink/65">
                Start donating to publish the next item for your community.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* How It Works (4-step interactive walkthrough) */}
      <HowItWorksSection />

      {/* Impact Journey */}
      <ImpactJourneySection />

      {/* Give Back Calculator */}
      <GiveBackCalculatorSection />

      {/* Donation Stories (Clearly labelled samples) */}
      <DonationStoriesSection />

      {/* Community Wall */}
      <CommunityWallSection
        listings={overview?.featuredListings || []}
        recentCompleted={overview?.recentCompleted || []}
      />

      {/* Verified NGO Highlights */}
      <section className="border-t border-line bg-cream/65 px-6 py-20 sm:px-10">
        <div className="mx-auto max-w-7xl">
          <Reveal>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[2px] text-amberink">
                  Trusted Partners
                </p>
                <h2 className="mt-2 font-serif text-3xl font-medium text-darkgreen sm:text-4xl">
                  Verified NGO partners
                </h2>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link to="/ngos" className="btn-secondary text-xs">
                  NGO Directory
                </Link>
                <Link to="/auth?mode=register&role=NGO" className="btn-primary text-xs">
                  Register an NGO
                </Link>
              </div>
            </div>
          </Reveal>

          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {(overview?.verifiedNgos || []).map((ngo) => (
              <Link
                key={ngo.id}
                to={`/ngos/${ngo.id}`}
                className="card-surface flex items-start gap-4 p-6 transition hover:-translate-y-0.5 hover:border-freshgreen hover:shadow-lift"
              >
                <div className="grid h-13 w-13 shrink-0 place-items-center rounded-2xl bg-mint px-4 py-3 font-serif text-xl text-forest">
                  {ngo.name.charAt(0)}
                </div>
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {ngo.isVerified && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-mint px-2.5 py-0.5 text-[10px] font-bold text-darkgreen">
                        <ShieldCheck className="h-3 w-3 text-forest" /> VERIFIED
                      </span>
                    )}
                    {ngo.isDemo && (
                      <span className="rounded-full bg-cream px-2.5 py-0.5 text-[10px] font-semibold text-ink/65">
                        DEMO PROFILE
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 font-serif text-xl font-medium text-darkgreen">{ngo.name}</h3>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink/70">
                    {ngo.description}
                  </p>
                  <p className="mt-2.5 text-[11px] font-medium text-forest">
                    <Building2 className="mr-1 inline h-3.5 w-3.5 text-amberink" />
                    {ngo.city} · Accepts: {ngo.acceptedCategories.join(', ')}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* AI Governance Section */}
      <section className="bg-forest px-6 py-20 text-cream sm:px-10">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[2px] text-orange">
              Human-Governed Agentic AI
            </p>
            <h2 className="mt-3 font-serif text-3xl font-medium text-white sm:text-5xl">
              Smart assistance, human accountability.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-mint/90">
              NEEDNEST uses 7 specialized AI agents to classify items, match local NGOs, screen food expiry risks, and detect duplicates—while keeping final safety, verification, and handover decisions in human hands.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/assistant" className="btn-accent text-xs">
                <Sparkles className="h-4 w-4" />
                Open AI Assistant
              </Link>
              <Link
                to="/about"
                className="inline-flex items-center rounded-xl border border-white/25 px-5 py-3 text-xs font-semibold text-white transition hover:bg-white/10"
              >
                Read Governance Model
              </Link>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {[
              {
                tier: 'GREEN',
                title: 'Smart Matching & NGO Recs',
                desc: 'Ranks verified NGOs and donations by locality, category, quantity, and urgency.',
              },
              {
                tier: 'YELLOW',
                title: 'Classification & Quality',
                desc: 'Suggests categories and polishes descriptions—requiring donor confirmation.',
              },
              {
                tier: 'RED',
                title: 'Food Safety Screening',
                desc: 'Blocks expired food and flags high-risk listings for human moderator review.',
              },
              {
                tier: 'RED',
                title: 'Admin Governance Queue',
                desc: 'Logs every AI action with human-in-the-loop approval and audit trails.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-white/15 bg-darkgreen/65 p-5 transition hover:border-orange/50"
              >
                <span className="inline-block rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-orange">
                  {item.tier} TIER
                </span>
                <h3 className="mt-3 font-serif text-lg font-medium text-white">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-mint/80">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ & Support Info */}
      <section className="bg-paper px-6 py-20 sm:px-10">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[2px] text-amberink">
              Frequently Asked Questions
            </p>
            <h2 className="mt-2 font-serif text-3xl font-medium text-darkgreen">
              Common questions
            </h2>
            <div className="mt-6 space-y-3">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className="rounded-2xl border border-line bg-cream/55 transition">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold text-darkgreen"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-amberink transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="border-t border-line/70 px-5 py-3.5 text-xs leading-relaxed text-ink/75">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="card-surface flex flex-col justify-between bg-cream/65 p-8">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[2px] text-amberink">
                Need Human Support?
              </p>
              <h3 className="mt-2 font-serif text-2xl font-medium text-darkgreen">
                We&apos;re here to help.
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-ink/75">
                Have a question about an NGO application, safety report, or pickup handover? Reach our human support desk directly.
              </p>
              <div className="mt-6 space-y-3 text-xs text-ink/85">
                <p className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 text-amberink" />
                  <span>support@neednest.example (Placeholder)</span>
                </p>
                <p className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 text-amberink" />
                  <span>+91-80-4000-0000 (Placeholder)</span>
                </p>
              </div>
            </div>
            <div className="mt-8 flex flex-col gap-2.5">
              <Link to="/support" className="btn-primary justify-center text-xs">
                Visit Help &amp; Support
              </Link>
              <Link to="/auth?mode=register" className="btn-secondary justify-center text-xs">
                <Users className="h-3.5 w-3.5" />
                Join the Community
              </Link>
            </div>
          </div>
        </div>
      </section>

      <DonationPreviewModal
        listing={previewListing}
        open={Boolean(previewListing)}
        onClose={() => setPreviewListing(null)}
        onToggleSave={handleToggleSave}
      />
    </div>
  );
}
