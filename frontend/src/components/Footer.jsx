import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Phone, ShieldCheck, ArrowUpRight } from 'lucide-react';
import { Modal } from './UIState';

export default function Footer() {
  const [legalModal, setLegalModal] = useState(null);

  return (
    <footer className="border-t border-darkgreen/20 bg-forest px-6 py-14 text-cream sm:px-10">
      <div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-2 lg:grid-cols-[1.25fr_1fr_1fr_1fr_1.15fr]">
        <div>
          <Link to="/" className="flex items-center gap-2.5 text-xl font-bold tracking-tight text-white">
            <span className="grid h-9 w-9 place-items-center rounded-[50%_50%_50%_14%] bg-cream font-serif text-lg font-normal text-forest">
              n
            </span>
            <span className="font-sans lowercase tracking-[-1px]">neednest</span>
          </Link>
          <p className="mt-4 max-w-xs text-xs leading-relaxed text-mint/90">
            Give More. Waste Less. A community redistribution platform connecting generous households, recipients, and verified NGOs—never a commercial storefront.
          </p>
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-darkgreen/60 px-3 py-1 text-[11px] font-medium text-mint">
            <ShieldCheck className="h-3.5 w-3.5 text-orange" />
            Human-governed safety & NGO checks
          </div>
        </div>

        <div className="space-y-2.5 text-xs">
          <p className="font-semibold uppercase tracking-[1.6px] text-orange">Quick Links</p>
          <div className="flex flex-col gap-2 text-mint/85">
            <Link to="/" className="transition hover:text-white">Home</Link>
            <Link to="/explore" className="transition hover:text-white">Explore Donations</Link>
            <Link to="/donate" className="transition hover:text-white">Start Donating</Link>
            <a href="/#how-it-works" className="transition hover:text-white">How It Works</a>
            <Link to="/about" className="transition hover:text-white">About NEEDNEST</Link>
          </div>
        </div>

        <div className="space-y-2.5 text-xs">
          <p className="font-semibold uppercase tracking-[1.6px] text-orange">Categories</p>
          <div className="flex flex-col gap-2 text-mint/85">
            <Link to="/marketplace/food" className="transition hover:text-white">Food & Groceries</Link>
            <Link to="/marketplace/non-food?category=clothing" className="transition hover:text-white">Clothing & Warmth</Link>
            <Link to="/marketplace/non-food?category=books" className="transition hover:text-white">Books & Education</Link>
            <Link to="/marketplace/non-food?category=furniture" className="transition hover:text-white">Furniture & Home</Link>
            <Link to="/marketplace/non-food?category=essentials" className="transition hover:text-white">Daily Essentials</Link>
          </div>
        </div>

        <div className="space-y-2.5 text-xs">
          <p className="font-semibold uppercase tracking-[1.6px] text-orange">NGO Partners</p>
          <div className="flex flex-col gap-2 text-mint/85">
            <Link to="/ngos" className="transition hover:text-white">Verified NGO Directory</Link>
            <Link to="/auth?mode=register&role=NGO" className="transition hover:text-white">Register an NGO</Link>
            <Link to="/assistant" className="transition hover:text-white">AI Matching & Help</Link>
            <Link to="/support" className="inline-flex items-center gap-1 transition hover:text-white">
              Support Desk <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
        </div>

        <div className="space-y-2.5 text-xs">
          <p className="font-semibold uppercase tracking-[1.6px] text-orange">Support Config</p>
          <p className="flex items-center gap-2 text-mint/90">
            <Mail className="h-3.5 w-3.5 shrink-0 text-orange" />
            <span>support@neednest.example</span>
          </p>
          <p className="flex items-center gap-2 text-mint/90">
            <Phone className="h-3.5 w-3.5 shrink-0 text-orange" />
            <span>+91-80-4000-0000</span>
          </p>
          <p className="text-[11px] leading-relaxed text-mint/65">
            Configured prototype placeholder desk. Submit tickets anytime via Help & Support for admin review.
          </p>
          <div className="flex flex-wrap gap-3 pt-2 text-[11px] font-medium text-cream">
            <button
              type="button"
              onClick={() => setLegalModal('privacy')}
              className="underline decoration-white/35 underline-offset-4 transition hover:text-orange"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => setLegalModal('terms')}
              className="underline decoration-white/35 underline-offset-4 transition hover:text-orange"
            >
              Terms of Use
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-12 flex max-w-7xl flex-col items-start justify-between gap-3 border-t border-white/15 pt-6 text-[11px] text-mint/75 sm:flex-row sm:items-center">
        <span>© {new Date().getFullYear()} NEEDNEST · Give More. Waste Less.</span>
        <span>Demo profiles, sample stories, and impact calculator estimates are clearly labelled.</span>
      </div>

      <Modal
        open={Boolean(legalModal)}
        onClose={() => setLegalModal(null)}
        title={legalModal === 'privacy' ? 'NEEDNEST Privacy Commitments' : 'NEEDNEST Community Terms'}
        maxWidth="max-w-lg"
      >
        {legalModal === 'privacy' ? (
          <div className="space-y-3 text-xs leading-relaxed text-ink/80">
            <p>
              <strong>Donor Contact Privacy:</strong> Your phone number and exact pickup street address are never shown on public listings. Only your city and locality appear publicly until you approve a donation request.
            </p>
            <p>
              <strong>Community Wall & Stories:</strong> Public community activity displays only first-name/item summaries or demo labels, without exposing personal contact data.
            </p>
            <p>
              <strong>Human Oversight:</strong> Support inquiries and listing safety reports go directly to human platform moderators.
            </p>
          </div>
        ) : (
          <div className="space-y-3 text-xs leading-relaxed text-ink/80">
            <p>
              <strong>Zero-Cost Redistribution:</strong> Items shared on NEEDNEST are donated freely and must never be listed for sale or commercial resale.
            </p>
            <p>
              <strong>Food Safety Responsibility:</strong> Donors must provide honest expiry dates and storage notes. Automated screening blocks expired items and flags short shelf-life food for review, but never certifies food as safe.
            </p>
            <p>
              <strong>Verified NGO Badges:</strong> Only organisations reviewed and approved by a platform administrator receive the Verified NGO badge.
            </p>
          </div>
        )}
      </Modal>
    </footer>
  );
}
