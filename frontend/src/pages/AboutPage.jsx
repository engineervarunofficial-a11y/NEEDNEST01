import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Recycle, Users, Sparkles, ArrowUpRight } from 'lucide-react';
import { SafeEditorialImage, CATEGORY_IMAGES } from '../components/Illustrations';

export default function AboutPage() {
  return (
    <div className="bg-cream/35">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 overflow-hidden rounded-3xl border border-line bg-gradient-to-br from-cream via-paper to-mint/45 p-8 shadow-card sm:p-12 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[2px] text-amberink">
              About NEEDNEST
            </p>
            <h1 className="mt-3 font-serif text-4xl font-medium text-darkgreen sm:text-5xl">
              Give More. Waste Less.
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ink/80 sm:text-base">
              &ldquo;What you don&apos;t need could be everything to someone else.&rdquo; NEEDNEST brings households, students, local shops, community recipients, and verified NGOs together on one transparent redistribution platform.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/explore" className="btn-primary text-xs">
                Explore Donations
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <Link to="/ngos" className="btn-secondary text-xs">
                Browse Verified NGOs
              </Link>
            </div>
          </div>
          <div className="aspect-[16/11] overflow-hidden rounded-2xl border border-line bg-mint/40">
            <SafeEditorialImage
              src={CATEGORY_IMAGES.hero}
              fallbackCategory="essentials"
              alt="NEEDNEST volunteers sorting community donations"
              className="h-full w-full object-cover"
            />
          </div>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <div className="card-surface p-7">
            <div className="grid h-11 w-11 place-items-center rounded-xl bg-mint text-forest">
              <Recycle className="h-5 w-5 text-amberink" />
            </div>
            <h2 className="mt-4 font-serif text-2xl font-medium text-darkgreen">The Problem</h2>
            <p className="mt-2 text-xs leading-relaxed text-ink/75">
              Every day, usable textbooks, winter clothing, furniture, hygiene supplies, and unopened groceries sit unused or go to waste while community organisations actively search for those exact essentials.
            </p>
          </div>

          <div className="card-surface p-7">
            <div className="grid h-11 w-11 place-items-center rounded-xl bg-mint text-forest">
              <Users className="h-5 w-5 text-forest" />
            </div>
            <h2 className="mt-4 font-serif text-2xl font-medium text-darkgreen">Our Solution</h2>
            <p className="mt-2 text-xs leading-relaxed text-ink/75">
              NEEDNEST is built specifically for non-commercial redistribution—not buying or selling. Every donation flows through structured category forms, quantity-locked requests, and mutual pickup confirmation.
            </p>
          </div>

          <div className="card-surface p-7">
            <div className="grid h-11 w-11 place-items-center rounded-xl bg-mint text-forest">
              <ShieldCheck className="h-5 w-5 text-forest" />
            </div>
            <h2 className="mt-4 font-serif text-2xl font-medium text-darkgreen">Trust &amp; Verification</h2>
            <p className="mt-2 text-xs leading-relaxed text-ink/75">
              Organisations remain Pending until an administrator checks their registration details. Donor contact details stay protected until a donation request is accepted.
            </p>
          </div>

          <div className="card-surface p-7">
            <div className="grid h-11 w-11 place-items-center rounded-xl bg-mint text-forest">
              <Sparkles className="h-5 w-5 text-amberink" />
            </div>
            <h2 className="mt-4 font-serif text-2xl font-medium text-darkgreen">Responsible Agentic AI</h2>
            <p className="mt-2 text-xs leading-relaxed text-ink/75">
              Our 7 AI agents classify items, match local NGOs, improve listing clarity without inventing details, and flag short-expiry food for human moderators. AI never certifies food safety or overrides human accountability.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
