import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Camera,
  Sparkles,
  ShieldCheck,
  Truck,
  Calculator,
  ArrowUpRight,
  MapPin,
  Heart,
  BookOpen,
  Utensils,
  Shirt,
  Armchair,
  Package,
  Lock,
  CheckCircle2,
  Leaf,
} from 'lucide-react';
import { Reveal } from './MotionPrimitives';
import { ImpactJourneyIllustration, SafeEditorialImage, CATEGORY_IMAGES } from './Illustrations';
import { CategoryLabel } from './UIState';

const HOW_STEPS = [
  {
    step: '01',
    icon: Camera,
    title: 'List surplus in minutes',
    subtitle: 'Guided 5-step donation flow',
    description:
      'Pick a category, snap or drop item photos, and enter quantity and locality. Our Classification & Quality AI assistants suggest clean labels—never publishing without your confirmation.',
    highlight: 'Exact street address & phone remain hidden publicly.',
  },
  {
    step: '02',
    icon: ShieldCheck,
    title: 'Safety check & NGO match',
    subtitle: 'Human-governed screening',
    description:
      'Food donations are screened for expiry dates and storage notes, while Smart Matching connects your listing with verified local NGOs and nearby community members.',
    highlight: 'Expired food is blocked automatically; short-expiry items get moderator review.',
  },
  {
    step: '03',
    icon: Sparkles,
    title: 'Request & lock quantity',
    subtitle: 'Zero double-booking',
    description:
      'Verified NGOs or neighbours request the exact quantity they need. When you accept, remaining stock reserves atomically and private pickup details unlock safely.',
    highlight: 'Both sides see clear request status progress.',
  },
  {
    step: '04',
    icon: Truck,
    title: 'Mutual pickup & impact',
    subtitle: 'Confirmed by both sides',
    description:
      'Propose a date and handover window. A pickup only becomes Scheduled once both donor and recipient confirm, then marks Completed upon handover.',
    highlight: 'Completed handovers update live platform impact counters.',
  },
];

export function HowItWorksSection() {
  const [activeStep, setActiveStep] = useState(0);
  const current = HOW_STEPS[activeStep];
  const Icon = current.icon;

  return (
    <section id="how-it-works" className="bg-paper px-6 py-20 sm:px-10">
      <div className="mx-auto max-w-7xl">
        <Reveal>
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[2px] text-amberink">
                How NEEDNEST Works
              </p>
              <h2 className="mt-2 font-serif text-3xl font-medium text-darkgreen sm:text-5xl">
                Four calm steps from shelf to neighbour.
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-ink/70">
              No auctions, no spammy chats, and no wasted items. Every handover follows a structured, privacy-preserving workflow.
            </p>
          </div>
        </Reveal>

        <div className="mt-10 grid gap-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <div className="space-y-3">
            {HOW_STEPS.map((item, idx) => {
              const StepIcon = item.icon;
              const isSelected = activeStep === idx;
              return (
                <button
                  key={item.step}
                  type="button"
                  onClick={() => setActiveStep(idx)}
                  className={`flex w-full items-start gap-4 rounded-2xl border p-5 text-left transition-all duration-200 ${
                    isSelected
                      ? 'border-forest bg-cream shadow-card'
                      : 'border-line bg-paper hover:border-freshgreen hover:bg-cream/40'
                  }`}
                >
                  <div
                    className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl transition-colors ${
                      isSelected ? 'bg-forest text-white' : 'bg-mint text-forest'
                    }`}
                  >
                    <StepIcon className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold tracking-wider text-amberink">
                        STEP {item.step} · {item.subtitle}
                      </span>
                    </div>
                    <h3 className="mt-1 font-serif text-xl font-medium text-darkgreen">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-ink/70">{item.description}</p>
                  </div>
                </button>
              );
            })}
          </div>

          <Reveal delay={120}>
            <div className="relative overflow-hidden rounded-3xl border border-line bg-gradient-to-br from-cream via-paper to-mint/50 p-7 shadow-soft sm:p-9">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-forest px-3 py-1 text-[11px] font-semibold text-cream">
                  Step {current.step} of 04
                </span>
                <div className="flex gap-1.5">
                  {HOW_STEPS.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      aria-label={`View step ${idx + 1}`}
                      onClick={() => setActiveStep(idx)}
                      className={`h-2 rounded-full transition-all ${
                        activeStep === idx ? 'w-6 bg-forest' : 'w-2 bg-freshgreen/40'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="mt-8 flex items-center gap-4">
                <div className="grid h-16 w-16 place-items-center rounded-2xl bg-forest text-orange shadow-card">
                  <Icon className="h-8 w-8" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-amberink">
                    {current.subtitle}
                  </p>
                  <h3 className="font-serif text-2xl font-medium text-darkgreen sm:text-3xl">
                    {current.title}
                  </h3>
                </div>
              </div>

              <p className="mt-5 text-sm leading-relaxed text-ink/80">{current.description}</p>

              <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-freshgreen/35 bg-white/85 p-4 text-xs text-darkgreen">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-forest" />
                <span>{current.highlight}</span>
              </div>

              <div className="mt-7 flex flex-wrap gap-3">
                <Link to="/donate" className="btn-primary text-xs">
                  Start Donating
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
                <Link to="/explore" className="btn-secondary text-xs">
                  Explore Donations
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

const JOURNEY_STAGES = [
  {
    label: '1. Donor Lists Unused Item',
    detail:
      'A household or student lists clean textbooks, sealed pantry food, or warm jackets with city and locality only—keeping exact address private.',
    badge: 'Privacy Protected',
  },
  {
    label: '2. Verified NGO & Safety Screening',
    detail:
      'Admin-verified NGOs in the same city receive smart match priority, while food listings pass expiry and storage safety checks.',
    badge: 'Human-Verified Partners',
  },
  {
    label: '3. Mutual Handover to Recipient',
    detail:
      'Donor and NGO confirm the pickup slot together. Upon handover, the item reaches a local classroom, shelter, or family.',
    badge: 'Tracked Completion',
  },
];

export function ImpactJourneySection() {
  const [stage, setStage] = useState(0);

  return (
    <section className="bg-cream/80 px-6 py-20 sm:px-10">
      <div className="mx-auto max-w-7xl">
        <Reveal>
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-[11px] font-bold uppercase tracking-[2px] text-amberink">
              Impact Journey
            </p>
            <h2 className="mt-2 font-serif text-3xl font-medium text-darkgreen sm:text-4xl">
              Follow how one donation travels safely.
            </h2>
            <p className="mt-2.5 text-sm text-ink/70">
              Select each milestone below to trace how NEEDNEST protects donor privacy, verifies community partners, and confirms handovers.
            </p>
          </div>
        </Reveal>

        <div className="mt-10 rounded-3xl border border-line bg-paper p-6 shadow-soft sm:p-10">
          <ImpactJourneyIllustration activeStage={stage} />

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {JOURNEY_STAGES.map((item, idx) => (
              <button
                key={item.label}
                type="button"
                onClick={() => setStage(idx)}
                className={`rounded-2xl border p-5 text-left transition-all ${
                  stage === idx
                    ? 'border-forest bg-mint/40 shadow-card'
                    : 'border-line bg-cream/50 hover:border-freshgreen'
                }`}
              >
                <span className="inline-block rounded-full bg-paper px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-forest">
                  {item.badge}
                </span>
                <h3 className="mt-3 font-serif text-lg font-medium text-darkgreen">
                  {item.label}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-ink/75">{item.detail}</p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

const IMPACT_FACTORS = {
  food: { label: 'Food & Groceries', icon: Utensils, unit: 'kg / packs', kgPerUnit: 1.8, co2PerUnit: 2.5, reachLabel: 'Estimated meals or family pantry portions' },
  clothing: { label: 'Clothing & Blankets', icon: Shirt, unit: 'pieces', kgPerUnit: 0.7, co2PerUnit: 3.2, reachLabel: 'Estimated individuals kept warm' },
  books: { label: 'Books & Textbooks', icon: BookOpen, unit: 'books', kgPerUnit: 0.6, co2PerUnit: 1.4, reachLabel: 'Estimated learners equipped' },
  furniture: { label: 'Furniture & Home', icon: Armchair, unit: 'items', kgPerUnit: 14, co2PerUnit: 18, reachLabel: 'Estimated study/home setups supported' },
  essentials: { label: 'Daily Essentials', icon: Package, unit: 'kits', kgPerUnit: 1.2, co2PerUnit: 1.9, reachLabel: 'Estimated household hygiene kits' },
};

export function GiveBackCalculatorSection() {
  const [cat, setCat] = useState('books');
  const [qty, setQty] = useState(5);

  const factor = IMPACT_FACTORS[cat];
  const estimatedKg = (qty * factor.kgPerUnit).toFixed(1);
  const estimatedCo2 = (qty * factor.co2PerUnit).toFixed(1);

  return (
    <section className="bg-paper px-6 py-20 sm:px-10">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-8 rounded-3xl border border-line bg-gradient-to-br from-forest to-darkgreen p-7 text-cream shadow-soft sm:p-12 lg:grid-cols-[1fr_1.05fr] lg:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-orange">
              <Calculator className="h-3.5 w-3.5" />
              Give Back Calculator (Estimates)
            </span>
            <h2 className="mt-4 font-serif text-3xl font-medium text-white sm:text-4xl">
              Estimate your reuse impact before you list.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-mint/85">
              Choose a category and quantity to preview how much usable material you could keep in circulation instead of sitting idle or going to landfill.
            </p>
            <p className="mt-4 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-[11px] text-mint/80">
              <strong>Estimate Notice:</strong> Figures shown are illustrative planning estimates based on typical item weights, not verified carbon audit measurements.
            </p>
          </div>

          <div className="rounded-2xl bg-paper p-6 text-ink shadow-card sm:p-7">
            <label className="block text-xs font-semibold text-darkgreen">
              1. What would you like to donate?
            </label>
            <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {Object.entries(IMPACT_FACTORS).map(([slug, item]) => {
                const CatIcon = item.icon;
                return (
                  <button
                    key={slug}
                    type="button"
                    onClick={() => setCat(slug)}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium transition ${
                      cat === slug
                        ? 'border-forest bg-forest text-white'
                        : 'border-line bg-cream/70 text-ink hover:border-freshgreen'
                    }`}
                  >
                    <CatIcon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{item.label.split(' ')[0]}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-5">
              <div className="flex items-center justify-between text-xs font-semibold text-darkgreen">
                <label htmlFor="calc-qty">2. Approximate Quantity ({factor.unit})</label>
                <span className="rounded-full bg-mint px-2.5 py-0.5 text-forest">{qty} {factor.unit}</span>
              </div>
              <input
                id="calc-qty"
                type="range"
                min={1}
                max={30}
                value={qty}
                onChange={(e) => setQty(Number(e.target.value))}
                className="mt-2.5 w-full accent-forest"
              />
            </div>

            <div className="mt-6 grid grid-cols-3 gap-3 border-t border-line pt-5 text-center">
              <div className="rounded-xl bg-cream p-3">
                <p className="font-serif text-2xl font-medium text-forest">~{estimatedKg} kg</p>
                <p className="mt-0.5 text-[10px] font-medium text-ink/65">Est. waste diverted</p>
              </div>
              <div className="rounded-xl bg-cream p-3">
                <p className="font-serif text-2xl font-medium text-forest">~{estimatedCo2} kg</p>
                <p className="mt-0.5 text-[10px] font-medium text-ink/65">Est. CO₂e saved</p>
              </div>
              <div className="rounded-xl bg-mint/50 p-3">
                <p className="font-serif text-2xl font-medium text-darkgreen">~{qty}</p>
                <p className="mt-0.5 text-[10px] font-medium text-ink/70">{factor.reachLabel}</p>
              </div>
            </div>

            <Link
              to={`/donate?category=${cat}`}
              className="btn-accent mt-5 w-full justify-center text-xs"
            >
              <Leaf className="h-4 w-4" />
              Donate {factor.label} Now
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

const SAMPLE_STORIES = [
  {
    id: 'story-1',
    tag: 'Books & Education · Sample Story',
    title: '20 bilingual storybooks find a weekend reading corner',
    quote:
      'Instead of collecting dust after my kids grew up, our storybooks and art pads were picked up in one morning for an after-school reading circle.',
    route: 'Indiranagar → Community Care Collective (Demo NGO)',
    image: CATEGORY_IMAGES.books,
    cat: 'books',
  },
  {
    id: 'story-2',
    tag: 'Clothing & Warmth · Sample Story',
    title: 'Winter jackets & fleece blankets sorted before the cold wave',
    quote:
      'Knowing exactly which NGO served Koramangala and confirming a 4–6 PM pickup slot made sharing twelve winter pieces effortless.',
    route: 'Koramangala → Evening Shelter Drive',
    image: CATEGORY_IMAGES.clothing,
    cat: 'clothing',
  },
  {
    id: 'story-3',
    tag: 'Food & Groceries · Sample Story',
    title: 'Sealed wheat flour and dal packs redistributed safely',
    quote:
      'The expiry check and clear storage fields gave the receiving community kitchen full confidence before pickup.',
    route: 'Bengaluru Pantry → Verified Food Partner',
    image: CATEGORY_IMAGES.food,
    cat: 'food',
  },
];

export function DonationStoriesSection() {
  return (
    <section className="bg-cream/65 px-6 py-20 sm:px-10">
      <div className="mx-auto max-w-7xl">
        <Reveal>
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[2px] text-amberink">
                Donation Stories (Sample Illustrations)
              </p>
              <h2 className="mt-2 font-serif text-3xl font-medium text-darkgreen sm:text-4xl">
                Everyday items, meaningful second chapters.
              </h2>
            </div>
            <span className="rounded-full border border-line bg-paper px-3.5 py-1.5 text-[11px] font-medium text-ink/70">
              Clearly labelled sample journeys
            </span>
          </div>
        </Reveal>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {SAMPLE_STORIES.map((story, idx) => (
            <Reveal key={story.id} delay={idx * 90}>
              <article className="card-surface flex h-full flex-col overflow-hidden transition-transform duration-300 hover:-translate-y-1 hover:shadow-lift">
                <div className="aspect-[16/10] w-full overflow-hidden bg-mint/40">
                  <SafeEditorialImage
                    src={story.image}
                    fallbackCategory={story.cat}
                    alt={story.title}
                    className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                  />
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amberink">
                    {story.tag}
                  </span>
                  <h3 className="mt-2 font-serif text-xl font-medium text-darkgreen">
                    {story.title}
                  </h3>
                  <p className="mt-2.5 flex-1 text-xs leading-relaxed text-ink/75">
                    &ldquo;{story.quote}&rdquo;
                  </p>
                  <p className="mt-4 border-t border-line pt-3 text-[11px] font-semibold text-forest">
                    {story.route}
                  </p>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function CommunityWallSection({ listings = [], recentCompleted = [] }) {
  return (
    <section className="bg-paper px-6 py-20 sm:px-10">
      <div className="mx-auto max-w-7xl">
        <Reveal>
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[2px] text-amberink">
                Live Community Wall
              </p>
              <h2 className="mt-2 font-serif text-3xl font-medium text-darkgreen sm:text-4xl">
                Recent community sharing activity
              </h2>
              <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-ink/65">
                <Lock className="h-3.5 w-3.5 text-forest" />
                Privacy-safe feed: shows general area and item summaries only—never personal contacts.
              </p>
            </div>
            <Link to="/explore" className="btn-secondary text-xs">
              Explore All Activity
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </Reveal>

        {listings.length === 0 && recentCompleted.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-line bg-cream/60 p-10 text-center">
            <p className="font-serif text-xl text-darkgreen">Community activity will appear here</p>
            <p className="mt-1 text-xs text-ink/65">
              Be the first to share a useful item in your neighbourhood.
            </p>
            <Link to="/donate" className="btn-primary mt-4 text-xs">
              Start Donating
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {listings.slice(0, 4).map((item) => (
              <Link
                key={item.id}
                to={`/donations/${item.id}`}
                className="group rounded-2xl border border-line bg-cream/55 p-5 transition-all hover:-translate-y-0.5 hover:border-freshgreen hover:bg-paper hover:shadow-card"
              >
                <div className="flex items-center justify-between gap-2">
                  <CategoryLabel slug={item.categorySlug} />
                  {item.isDemo && (
                    <span className="rounded-full bg-paper px-2 py-0.5 text-[10px] font-semibold text-ink/60">
                      Demo
                    </span>
                  )}
                </div>
                <h3 className="mt-3 line-clamp-2 font-serif text-base font-medium text-darkgreen group-hover:text-forest">
                  {item.title}
                </h3>
                <p className="mt-2 flex items-center gap-1 text-[11px] text-ink/70">
                  <MapPin className="h-3.5 w-3.5 text-amberink" />
                  {item.locationArea}, {item.locationCity}
                </p>
                <p className="mt-1 text-[11px] font-semibold text-forest">
                  {item.quantityAvailable} {item.unit} available
                </p>
              </Link>
            ))}

            {recentCompleted.slice(0, 4).map((handover) => (
              <div
                key={handover.id}
                className="rounded-2xl border border-freshgreen/35 bg-mint/35 p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-forest px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
                    <Heart className="h-3 w-3 text-orange" /> Handover Done
                  </span>
                  {handover.isDemo && (
                    <span className="rounded-full bg-paper px-2 py-0.5 text-[10px] font-semibold text-ink/60">
                      Demo
                    </span>
                  )}
                </div>
                <h3 className="mt-3 line-clamp-2 font-serif text-base font-medium text-darkgreen">
                  {handover.title}
                </h3>
                <p className="mt-2 text-[11px] text-ink/75">
                  Received by <strong>{handover.ngoName}</strong>
                </p>
                <p className="mt-1 text-[11px] text-ink/60">
                  {handover.city} · {handover.quantity} unit(s)
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
