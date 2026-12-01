import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { Building2, UserCheck, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ErrorBanner } from '../components/UIState';

const CATEGORY_OPTIONS = [
  { slug: 'food', label: 'Food & Groceries' },
  { slug: 'clothing', label: 'Clothing' },
  { slug: 'books', label: 'Books & Education' },
  { slug: 'furniture', label: 'Furniture & Home' },
  { slug: 'essentials', label: 'Other Essentials' },
];

export default function AuthPage() {
  const [searchParams] = useSearchParams();
  const [mode, setMode] = useState(searchParams.get('mode') === 'register' ? 'register' : 'login');
  const [role, setRole] = useState(searchParams.get('role') === 'NGO' ? 'NGO' : 'DONOR');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [phone, setPhone] = useState('');

  // NGO fields
  const [ngoName, setNgoName] = useState('');
  const [ngoDescription, setNgoDescription] = useState('');
  const [regNumber, setRegNumber] = useState('');
  const [ngoAddress, setNgoAddress] = useState('');
  const [areasServed, setAreasServed] = useState('');
  const [website, setWebsite] = useState('');
  const [operatingHours, setOperatingHours] = useState('');
  const [collectionInfo, setCollectionInfo] = useState('');
  const [documentType, setDocumentType] = useState('Society / Trust Registration Certificate');
  const [documentRef, setDocumentRef] = useState('');
  const [acceptedCategories, setAcceptedCategories] = useState(['food', 'clothing']);

  const { user, login, register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (user) {
      const dest =
        location.state?.from ||
        (user.role === 'ADMIN' ? '/admin' : user.role === 'NGO' ? '/ngo/dashboard' : '/dashboard');
      navigate(dest, { replace: true });
    }
  }, [user, navigate, location.state]);

  const toggleCategory = (slug) => {
    setAcceptedCategories((prev) =>
      prev.includes(slug) ? prev.filter((c) => c !== slug) : [...prev, slug]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (mode === 'login') {
        const loggedIn = await login(email, password);
        showToast(`Welcome back, ${loggedIn.name}!`, 'success');
      } else {
        const payload = {
          name,
          email,
          password,
          role,
          city,
          phone,
        };
        if (role === 'NGO') {
          if (acceptedCategories.length === 0) {
            throw new Error('Select at least one donation category your NGO accepts.');
          }
          payload.ngo = {
            name: ngoName,
            description: ngoDescription,
            registrationNumber: regNumber,
            address: ngoAddress,
            city,
            areasServed: areasServed
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
            email,
            phone,
            website,
            acceptedCategories,
            operatingHours,
            collectionInfo,
            documentType,
            documentRef,
          };
        }
        const registered = await register(payload);
        showToast(
          registered.role === 'NGO'
            ? 'NGO application submitted! Status is Pending until admin verification.'
            : 'Account created! Welcome to NEEDNEST.',
          'success'
        );
      }
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail, demoPass) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword(demoPass);
    setError('');
  };

  return (
    <div className="bg-cream/60 px-4 py-12 sm:px-6">
      <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="card-surface p-6 sm:p-8">
          <div className="flex gap-2 rounded-xl bg-cream p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`flex-1 rounded-lg py-2.5 text-xs font-semibold transition ${
                mode === 'login' ? 'bg-forest text-white' : 'text-ink/70 hover:text-forest'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`flex-1 rounded-lg py-2.5 text-xs font-semibold transition ${
                mode === 'register' ? 'bg-forest text-white' : 'text-ink/70 hover:text-forest'
              }`}
            >
              Create Account
            </button>
          </div>

          <h1 className="mt-6 font-serif text-3xl font-medium text-darkgreen">
            {mode === 'login' ? 'Welcome back to NEEDNEST' : 'Join the NEEDNEST community'}
          </h1>
          <p className="mt-1.5 text-xs text-ink/70">
            {mode === 'login'
              ? 'Sign in to manage donations, requests, pickup schedules, or NGO collections.'
              : 'Register as an individual donor/recipient or submit an NGO for verification.'}
          </p>

          <div className="mt-4">
            <ErrorBanner message={error} />
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-darkgreen">
                    Account Type
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setRole('DONOR')}
                      className={`flex items-center gap-2 rounded-xl border p-3 text-left text-xs transition ${
                        role === 'DONOR'
                          ? 'border-forest bg-mint/40 font-semibold text-darkgreen'
                          : 'border-line bg-white text-ink/75'
                      }`}
                    >
                      <UserCheck className="h-4 w-4 text-forest" />
                      <span>Donor / Individual</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRole('NGO')}
                      className={`flex items-center gap-2 rounded-xl border p-3 text-left text-xs transition ${
                        role === 'NGO'
                          ? 'border-forest bg-mint/40 font-semibold text-darkgreen'
                          : 'border-line bg-white text-ink/75'
                      }`}
                    >
                      <Building2 className="h-4 w-4 text-orange" />
                      <span>NGO / Organisation</span>
                    </button>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Full Name *</label>
                    <input
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your full name"
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">City *</label>
                    <input
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g. Bengaluru"
                      className="input-field"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold">Email Address *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Password *</label>
              <input
                type="password"
                required
                minLength={mode === 'register' ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'register' ? 'Minimum 8 characters' : 'Enter password'}
                className="input-field"
              />
            </div>

            {mode === 'register' && role === 'NGO' && (
              <div className="space-y-4 rounded-2xl border border-forest/20 bg-cream/70 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-forest">
                  Organisation & Verification Details
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Organisation Name *</label>
                    <input
                      required
                      value={ngoName}
                      onChange={(e) => setNgoName(e.target.value)}
                      placeholder="Registered NGO name"
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Registration Number *</label>
                    <input
                      required
                      value={regNumber}
                      onChange={(e) => setRegNumber(e.target.value)}
                      placeholder="Trust / Society / 12A Reg #"
                      className="input-field"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold">Description *</label>
                  <textarea
                    required
                    rows={3}
                    value={ngoDescription}
                    onChange={(e) => setNgoDescription(e.target.value)}
                    placeholder="Who you serve, communities supported, and redistribution focus..."
                    className="input-field"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Contact Phone *</label>
                    <input
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91-..."
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Areas Served (comma-separated) *</label>
                    <input
                      required
                      value={areasServed}
                      onChange={(e) => setAreasServed(e.target.value)}
                      placeholder="Indiranagar, Koramangala"
                      className="input-field"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold">Office Address *</label>
                  <input
                    required
                    value={ngoAddress}
                    onChange={(e) => setNgoAddress(e.target.value)}
                    placeholder="Street address"
                    className="input-field"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Operating Hours</label>
                    <input
                      value={operatingHours}
                      onChange={(e) => setOperatingHours(e.target.value)}
                      placeholder="Mon–Sat, 9 AM – 6 PM"
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Website (optional)</label>
                    <input
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                      placeholder="https://..."
                      className="input-field"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold">Collection Details</label>
                  <input
                    value={collectionInfo}
                    onChange={(e) => setCollectionInfo(e.target.value)}
                    placeholder="Van pickups, drop-off desk info..."
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold">Accepted Donation Categories *</label>
                  <div className="flex flex-wrap gap-2">
                    {CATEGORY_OPTIONS.map((c) => (
                      <button
                        key={c.slug}
                        type="button"
                        onClick={() => toggleCategory(c.slug)}
                        className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                          acceptedCategories.includes(c.slug)
                            ? 'border-forest bg-forest text-white'
                            : 'border-line bg-white text-ink/75'
                        }`}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Verification Document Type *</label>
                    <input
                      required
                      value={documentType}
                      onChange={(e) => setDocumentType(e.target.value)}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Document Reference / Filing ID *</label>
                    <input
                      required
                      value={documentRef}
                      onChange={(e) => setDocumentRef(e.target.value)}
                      placeholder="Certificate ID or URL"
                      className="input-field"
                    />
                  </div>
                </div>
                <p className="text-[11px] text-ink/65">
                  Note: NGOs remain in <strong>Pending</strong> status until a human administrator verifies the submitted registration details.
                </p>
              </div>
            )}

            <button type="submit" disabled={submitting} className="btn-primary w-full justify-center">
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In to NEEDNEST'
                : role === 'NGO'
                ? 'Submit NGO Registration'
                : 'Create Donor Account'}
            </button>
          </form>
        </div>

        {/* Demo Quick Login Card */}
        <aside className="space-y-4">
          <div className="card-surface p-6">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-orange">
              <ShieldCheck className="h-4 w-4" />
              Demo Accounts (Clearly Labelled)
            </div>
            <p className="mt-2 text-xs leading-relaxed text-ink/70">
              Use these seeded demo credentials to explore each role right away, or create your own account.
            </p>
            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                onClick={() => fillDemo('ananya.donor@neednest.example', 'DonorPass123!')}
                className="w-full rounded-xl border border-line bg-cream/70 p-3 text-left transition hover:border-forest"
              >
                <p className="text-xs font-semibold text-darkgreen">Demo Donor (Ananya Sharma)</p>
                <p className="text-[11px] text-ink/65">ananya.donor@neednest.example · DonorPass123!</p>
              </button>
              <button
                type="button"
                onClick={() => fillDemo('care@neednest.example', 'NgoPass123!')}
                className="w-full rounded-xl border border-line bg-cream/70 p-3 text-left transition hover:border-forest"
              >
                <p className="text-xs font-semibold text-darkgreen">Demo Verified NGO (Community Care)</p>
                <p className="text-[11px] text-ink/65">care@neednest.example · NgoPass123!</p>
              </button>
              <button
                type="button"
                onClick={() => fillDemo('harbor@neednest.example', 'NgoPass123!')}
                className="w-full rounded-xl border border-line bg-cream/70 p-3 text-left transition hover:border-forest"
              >
                <p className="text-xs font-semibold text-darkgreen">Demo Pending NGO (Harbor Grain)</p>
                <p className="text-[11px] text-ink/65">harbor@neednest.example · NgoPass123!</p>
              </button>
              <button
                type="button"
                onClick={() => fillDemo('admin@neednest.example', 'AdminPass123!')}
                className="w-full rounded-xl border border-forest/30 bg-mint/40 p-3 text-left transition hover:border-forest"
              >
                <p className="text-xs font-semibold text-darkgreen">Demo Admin & AI Governance</p>
                <p className="text-[11px] text-ink/65">admin@neednest.example · AdminPass123!</p>
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
