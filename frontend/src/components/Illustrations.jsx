import React from 'react';

export const CATEGORY_IMAGES = {
  food: '/images/category-food.jpg',
  clothing: '/images/category-clothing.jpg',
  books: '/images/category-books.jpg',
  furniture: '/images/category-furniture.jpg',
  essentials: '/images/category-essentials.jpg',
  hero: '/images/hero-community.jpg',
  ngos: '/images/ngo-volunteers.jpg',
};

export function CategoryFallbackIllustration({ slug = 'essentials', className = 'h-full w-full' }) {
  const palettes = {
    food: { bg: '#DDE9DF', accent: '#E9A66B', deep: '#153F35', label: 'Food & Groceries' },
    clothing: { bg: '#F4EAE0', accent: '#75A98B', deep: '#153F35', label: 'Clothing & Warmth' },
    books: { bg: '#ECEFE6', accent: '#E9A66B', deep: '#153F35', label: 'Books & Learning' },
    furniture: { bg: '#F2ECE3', accent: '#75A98B', deep: '#153F35', label: 'Furniture & Home' },
    essentials: { bg: '#DDE9DF', accent: '#E9A66B', deep: '#153F35', label: 'Daily Essentials' },
  };
  const p = palettes[slug] || palettes.essentials;

  return (
    <svg viewBox="0 0 640 420" className={className} role="img" aria-label={p.label}>
      <rect width="640" height="420" fill={p.bg} />
      <circle cx="520" cy="90" r="110" fill={p.accent} opacity="0.22" />
      <circle cx="110" cy="340" r="130" fill={p.deep} opacity="0.08" />
      <rect x="110" y="76" width="420" height="268" rx="28" fill="#FFFFFF" stroke="#E2E4DA" strokeWidth="2" />
      <path d="M220 220 C220 155, 420 155, 420 220 L405 280 L235 280 Z" fill={p.bg} />
      <circle cx="320" cy="182" r="44" fill={p.accent} opacity="0.85" />
      <path d="M298 184 L315 200 L345 166" fill="none" stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <text x="320" y="314" textAnchor="middle" fontFamily="Georgia, serif" fontSize="22" fill={p.deep}>
        {p.label}
      </text>
    </svg>
  );
}

export function SafeEditorialImage({ src, fallbackCategory = 'essentials', alt, className = '' }) {
  const [failed, setFailed] = React.useState(false);

  if (failed || !src) {
    return <CategoryFallbackIllustration slug={fallbackCategory} className={className} />;
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function ImpactJourneyIllustration({ activeStage = 0 }) {
  return (
    <svg viewBox="0 0 820 240" className="w-full h-auto" role="img" aria-label="Donation journey from donor to verified NGO to community recipient">
      <defs>
        <linearGradient id="journeyLine" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#75A98B" />
          <stop offset="50%" stopColor="#E9A66B" />
          <stop offset="100%" stopColor="#153F35" />
        </linearGradient>
      </defs>

      {/* Connecting curved path */}
      <path
        d="M120 120 C 240 45, 310 45, 410 120 C 510 195, 580 195, 700 120"
        fill="none"
        stroke="#DDE9DF"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <path
        d="M120 120 C 240 45, 310 45, 410 120 C 510 195, 580 195, 700 120"
        fill="none"
        stroke="url(#journeyLine)"
        strokeWidth="4"
        strokeDasharray="10 8"
        strokeLinecap="round"
      />

      {/* Stage 1: Donor Home */}
      <g transform="translate(60, 62)">
        <rect
          x="0"
          y="0"
          width="120"
          height="116"
          rx="26"
          fill={activeStage === 0 ? '#153F35' : '#FFFFFF'}
          stroke={activeStage === 0 ? '#153F35' : '#DDE9DF'}
          strokeWidth="2.5"
        />
        <path
          d="M34 62 L60 40 L86 62 L86 88 L34 88 Z"
          fill={activeStage === 0 ? '#E9A66B' : '#DDE9DF'}
        />
        <rect x="52" y="68" width="16" height="20" rx="3" fill={activeStage === 0 ? '#FFFFFF' : '#153F35'} />
        <text
          x="60"
          y="106"
          textAnchor="middle"
          fontFamily="DM Sans, sans-serif"
          fontSize="11"
          fontWeight="700"
          fill={activeStage === 0 ? '#F8F6EF' : '#153F35'}
        >
          1. DONOR
        </text>
      </g>

      {/* Stage 2: Verified NGO / Safety Screening */}
      <g transform="translate(350, 62)">
        <rect
          x="0"
          y="0"
          width="120"
          height="116"
          rx="26"
          fill={activeStage === 1 ? '#153F35' : '#FFFFFF'}
          stroke={activeStage === 1 ? '#153F35' : '#DDE9DF'}
          strokeWidth="2.5"
        />
        <circle cx="60" cy="58" r="24" fill={activeStage === 1 ? '#75A98B' : '#DDE9DF'} />
        <path
          d="M49 58 L57 66 L73 49"
          fill="none"
          stroke={activeStage === 1 ? '#FFFFFF' : '#153F35'}
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text
          x="60"
          y="106"
          textAnchor="middle"
          fontFamily="DM Sans, sans-serif"
          fontSize="11"
          fontWeight="700"
          fill={activeStage === 1 ? '#F8F6EF' : '#153F35'}
        >
          2. VERIFIED HUB
        </text>
      </g>

      {/* Stage 3: Recipient / Community */}
      <g transform="translate(640, 62)">
        <rect
          x="0"
          y="0"
          width="120"
          height="116"
          rx="26"
          fill={activeStage === 2 ? '#153F35' : '#FFFFFF'}
          stroke={activeStage === 2 ? '#153F35' : '#DDE9DF'}
          strokeWidth="2.5"
        />
        <path
          d="M60 79 C43 68, 36 58, 36 49 C36 41, 42 36, 49 36 C54 36, 58 39, 60 43 C62 39, 66 36, 71 36 C78 36, 84 41, 84 49 C84 58, 77 68, 60 79 Z"
          fill={activeStage === 2 ? '#E9A66B' : '#75A98B'}
        />
        <text
          x="60"
          y="106"
          textAnchor="middle"
          fontFamily="DM Sans, sans-serif"
          fontSize="11"
          fontWeight="700"
          fill={activeStage === 2 ? '#F8F6EF' : '#153F35'}
        >
          3. RECIPIENT
        </text>
      </g>
    </svg>
  );
}
