import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

import { UPLOADS_DIR } from './middleware/upload.js';
import authRoutes from './routes/auth.js';
import listingRoutes from './routes/listings.js';
import requestRoutes from './routes/requests.js';
import ngoRoutes from './routes/ngos.js';
import adminRoutes from './routes/admin.js';
import aiRoutes from './routes/ai.js';
import notificationRoutes from './routes/notifications.js';
import dashboardRoutes from './routes/dashboard.js';
import publicRoutes from './routes/public.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  })
);

const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

// Allow the GitHub Pages frontend to call this API.
allowedOrigins.push('https://engineervarunofficial-a11y.github.io');

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin) || process.env.NODE_ENV !== 'production') {
        callback(null, true);
      } else {
        callback(new Error('CORS policy rejected this origin.'));
      }
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '4mb' }));
app.use(express.urlencoded({ extended: true, limit: '4mb' }));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 600,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many requests. Please slow down and try again shortly.' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 80,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please wait a few minutes.' },
});

if (process.env.NODE_ENV !== 'test') {
  app.use('/api', apiLimiter);
  app.use('/api/auth/login', authLimiter);
  app.use('/api/auth/register', authLimiter);
}

app.use('/uploads', express.static(UPLOADS_DIR));

// Editorial SVG illustration placeholder per category (works completely offline)
const CATEGORY_PALETTE = {
  food: { bg: '#E8EEE5', accent: '#E58B4A', tag: 'FOOD & GROCERIES' },
  clothing: { bg: '#F1E6DB', accent: '#164B3E', tag: 'CLOTHING & WEAR' },
  books: { bg: '#E8E9DF', accent: '#164B3E', tag: 'BOOKS & LEARNING' },
  furniture: { bg: '#EFE8DF', accent: '#E58B4A', tag: 'FURNITURE & HOME' },
  essentials: { bg: '#DCECE3', accent: '#164B3E', tag: 'ESSENTIALS' },
};

app.get('/api/placeholder-image/:category', (req, res) => {
  const cat = CATEGORY_PALETTE[req.params.category] || CATEGORY_PALETTE.essentials;
  const rawLabel = String(req.query.label || cat.tag).slice(0, 28);
  const safeLabel = rawLabel.replace(/[<>&"']/g, '');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420" viewBox="0 0 640 420">
    <rect width="640" height="420" fill="${cat.bg}" />
    <circle cx="510" cy="110" r="88" fill="${cat.accent}" opacity="0.16" />
    <circle cx="130" cy="340" r="110" fill="#164B3E" opacity="0.08" />
    <rect x="64" y="64" width="512" height="292" rx="18" fill="#FFFEFA" stroke="#E4E2D8" stroke-width="2" />
    <rect x="96" y="102" width="144" height="28" rx="14" fill="#DCECE3" />
    <text x="168" y="121" text-anchor="middle" font-family="Georgia, serif" font-size="11" font-weight="bold" fill="#164B3E" letter-spacing="1.4">${cat.tag}</text>
    <rect x="255" y="164" width="130" height="96" rx="12" fill="${cat.accent}" opacity="0.18" />
    <path d="M285 202 L320 176 L355 202 L355 244 L285 244 Z" fill="${cat.accent}" opacity="0.85" />
    <text x="320" y="302" text-anchor="middle" font-family="Georgia, serif" font-size="22" fill="#0E332B">${safeLabel}</text>
    <text x="320" y="330" text-anchor="middle" font-family="sans-serif" font-size="12" fill="#626C62">NEEDNEST Community Redistribution</text>
  </svg>`;

  res.setHeader('Content-Type', 'image/svg+xml');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.send(svg);
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'neednest-api', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/listings', listingRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/ngos', ngoRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api', publicRoutes);

// Serve built React app in production when frontend/dist exists
const frontendDist = path.resolve(__dirname, '../../frontend/dist');
if (process.env.NODE_ENV === 'production' && fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
}

app.use('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

app.use((err, _req, res, _next) => {
  console.error('Unhandled API error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'An unexpected server error occurred.',
  });
});

export default app;
