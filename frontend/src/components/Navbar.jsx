import React, { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  Bell,
  Menu,
  X,
  Plus,
  ShieldCheck,
  Sparkles,
  LogOut,
  User,
  LayoutDashboard,
  Building2,
  ChevronDown,
  Utensils,
  Package,
  Compass,
  ClipboardList,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, unreadNotifications, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [exploreOpen, setExploreOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const exploreRef = useRef(null);
  const profileRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
    setExploreOpen(false);
    setProfileOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    const onDocClick = (e) => {
      if (exploreRef.current && !exploreRef.current.contains(e.target)) {
        setExploreOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setExploreOpen(false);
        setProfileOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    setProfileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `relative py-1.5 text-xs font-semibold transition-colors after:absolute after:bottom-0 after:left-0 after:h-[2px] after:rounded-full after:bg-orange after:transition-all after:duration-200 ${
      isActive
        ? 'text-forest after:w-full'
        : 'text-ink/75 hover:text-forest after:w-0 hover:after:w-full'
    }`;

  const isExploreActive =
    location.pathname.startsWith('/explore') || location.pathname.startsWith('/marketplace');

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-paper/95 backdrop-blur-md">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="flex shrink-0 items-center gap-2.5 text-2xl font-bold tracking-tight text-forest"
        >
          <span className="grid h-9 w-9 place-items-center rounded-[50%_50%_50%_14%] bg-forest font-serif text-xl font-normal text-cream shadow-sm transition-transform duration-300 hover:scale-105">
            n
          </span>
          <span className="font-sans lowercase tracking-[-1.2px]">neednest</span>
        </Link>

        {/* Desktop Nav */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-5 lg:flex">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>

          <div className="relative" ref={exploreRef}>
            <button
              type="button"
              onClick={() => setExploreOpen((v) => !v)}
              aria-expanded={exploreOpen}
              className={`relative inline-flex items-center gap-1 py-1.5 text-xs font-semibold transition-colors after:absolute after:bottom-0 after:left-0 after:h-[2px] after:rounded-full after:bg-orange after:transition-all after:duration-200 ${
                isExploreActive
                  ? 'text-forest after:w-full'
                  : 'text-ink/75 hover:text-forest after:w-0 hover:after:w-full'
              }`}
            >
              <span>Explore</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  exploreOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {exploreOpen && (
              <div className="absolute left-0 top-full mt-2 w-64 rounded-2xl border border-line bg-paper p-2 shadow-lift animate-fade-in-up">
                <Link
                  to="/explore"
                  className="flex items-start gap-3 rounded-xl px-3 py-2.5 transition hover:bg-cream"
                >
                  <Compass className="mt-0.5 h-4 w-4 text-forest" />
                  <div>
                    <p className="text-xs font-semibold text-darkgreen">All Donations</p>
                    <p className="text-[11px] text-ink/65">Browse every category near you</p>
                  </div>
                </Link>
                <Link
                  to="/marketplace/food"
                  className="flex items-start gap-3 rounded-xl px-3 py-2.5 transition hover:bg-cream"
                >
                  <Utensils className="mt-0.5 h-4 w-4 text-amberink" />
                  <div>
                    <p className="text-xs font-semibold text-darkgreen">Food & Groceries</p>
                    <p className="text-[11px] text-ink/65">Screened staples & produce</p>
                  </div>
                </Link>
                <Link
                  to="/marketplace/non-food"
                  className="flex items-start gap-3 rounded-xl px-3 py-2.5 transition hover:bg-cream"
                >
                  <Package className="mt-0.5 h-4 w-4 text-freshgreen" />
                  <div>
                    <p className="text-xs font-semibold text-darkgreen">Clothing, Books & Home</p>
                    <p className="text-[11px] text-ink/65">Wearables, furniture & essentials</p>
                  </div>
                </Link>
              </div>
            )}
          </div>

          <NavLink to="/donate" className={navLinkClass}>
            Donate
          </NavLink>
          <NavLink to="/ngos" className={navLinkClass}>
            NGOs
          </NavLink>
          <a
            href="/#how-it-works"
            className="relative py-1.5 text-xs font-semibold text-ink/75 transition-colors after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-0 after:rounded-full after:bg-orange after:transition-all after:duration-200 hover:text-forest hover:after:w-full"
          >
            How It Works
          </a>
          <NavLink to="/about" className={navLinkClass}>
            About
          </NavLink>
          <NavLink to="/assistant" className={navLinkClass}>
            <span className="inline-flex items-center gap-1">
              <Sparkles className="h-3.5 w-3.5 text-amberink" />
              AI Hub
            </span>
          </NavLink>
        </nav>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-2.5 lg:flex">
          {user ? (
            <>
              <Link
                to="/notifications"
                aria-label="Notifications"
                className="relative rounded-xl border border-line bg-paper p-2.5 text-ink/75 transition hover:border-forest/40 hover:bg-cream hover:text-forest"
              >
                <Bell className="h-4 w-4" />
                {unreadNotifications > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-orange px-1 text-[10px] font-bold text-ink">
                    {unreadNotifications}
                  </span>
                )}
              </Link>

              <div className="relative" ref={profileRef}>
                <button
                  type="button"
                  onClick={() => setProfileOpen((v) => !v)}
                  aria-expanded={profileOpen}
                  className="inline-flex items-center gap-2 rounded-xl border border-line bg-cream/70 px-3 py-2 text-xs font-semibold text-darkgreen transition hover:border-forest/40 hover:bg-mint/40"
                >
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-forest text-[11px] font-bold text-cream">
                    {user.name?.charAt(0)?.toUpperCase() || 'U'}
                  </span>
                  <span className="max-w-[110px] truncate">{user.name?.split(' ')[0]}</span>
                  <ChevronDown className={`h-3.5 w-3.5 transition-transform ${profileOpen ? 'rotate-180' : ''}`} />
                </button>

                {profileOpen && (
                  <div className="absolute right-0 top-full mt-2 w-60 rounded-2xl border border-line bg-paper p-2 shadow-lift animate-fade-in-up">
                    <div className="border-b border-line px-3 py-2">
                      <p className="truncate text-xs font-semibold text-darkgreen">{user.name}</p>
                      <p className="truncate text-[11px] text-ink/60">{user.email}</p>
                    </div>
                    <div className="mt-1 space-y-0.5">
                      <Link
                        to="/dashboard"
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-ink transition hover:bg-cream"
                      >
                        <LayoutDashboard className="h-4 w-4 text-forest" />
                        Donor Dashboard
                      </Link>
                      {user.role === 'NGO' && (
                        <Link
                          to="/ngo/dashboard"
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-ink transition hover:bg-cream"
                        >
                          <Building2 className="h-4 w-4 text-amberink" />
                          NGO Operations Hub
                        </Link>
                      )}
                      {user.role === 'ADMIN' && (
                        <Link
                          to="/admin"
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-ink transition hover:bg-cream"
                        >
                          <ShieldCheck className="h-4 w-4 text-forest" />
                          Admin & AI Governance
                        </Link>
                      )}
                      <Link
                        to="/requests"
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-ink transition hover:bg-cream"
                      >
                        <ClipboardList className="h-4 w-4 text-forest" />
                        Requests & Pickups
                      </Link>
                      <Link
                        to="/profile"
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-ink transition hover:bg-cream"
                      >
                        <User className="h-4 w-4 text-forest" />
                        Profile Settings
                      </Link>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-red-700 transition hover:bg-red-50"
                      >
                        <LogOut className="h-4 w-4" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <Link
                to="/donate"
                className="btn-primary px-4 py-2.5 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                Start Donating
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/auth"
                className="btn-secondary px-4 py-2 text-xs"
              >
                Sign In
              </Link>
              <Link
                to="/donate"
                className="btn-primary px-4 py-2 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                Start Donating
              </Link>
            </>
          )}
        </div>

        {/* Mobile Actions */}
        <div className="flex items-center gap-2 lg:hidden">
          {user && (
            <Link
              to="/notifications"
              aria-label="Notifications"
              className="relative rounded-xl border border-line p-2 text-forest"
            >
              <Bell className="h-4 w-4" />
              {unreadNotifications > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-orange px-1 text-[10px] font-bold text-ink">
                  {unreadNotifications}
                </span>
              )}
            </Link>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            className="rounded-xl border border-line p-2 text-forest transition hover:bg-cream"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-line bg-paper px-4 py-5 shadow-soft lg:hidden animate-fade-in-up">
          <div className="flex flex-col gap-3">
            <Link to="/" className="rounded-xl px-2 py-1.5 text-sm font-medium text-ink hover:bg-cream">
              Home
            </Link>
            <Link to="/explore" className="rounded-xl px-2 py-1.5 text-sm font-medium text-ink hover:bg-cream">
              Explore Donations
            </Link>
            <Link to="/marketplace/food" className="rounded-xl px-2 py-1.5 text-sm font-medium text-ink hover:bg-cream">
              Food & Groceries
            </Link>
            <Link to="/marketplace/non-food" className="rounded-xl px-2 py-1.5 text-sm font-medium text-ink hover:bg-cream">
              Clothing, Books & Home
            </Link>
            <Link to="/ngos" className="rounded-xl px-2 py-1.5 text-sm font-medium text-ink hover:bg-cream">
              Verified NGOs
            </Link>
            <a href="/#how-it-works" onClick={() => setMobileOpen(false)} className="rounded-xl px-2 py-1.5 text-sm font-medium text-ink hover:bg-cream">
              How It Works
            </a>
            <Link to="/assistant" className="rounded-xl px-2 py-1.5 text-sm font-medium text-ink hover:bg-cream">
              NEEDNEST AI Assistant
            </Link>
            <Link to="/about" className="rounded-xl px-2 py-1.5 text-sm font-medium text-ink hover:bg-cream">
              About NEEDNEST
            </Link>
            <Link to="/support" className="rounded-xl px-2 py-1.5 text-sm font-medium text-ink hover:bg-cream">
              Help & Support
            </Link>

            <hr className="border-line" />

            {user ? (
              <>
                <Link to="/dashboard" className="rounded-xl px-2 py-1.5 text-sm font-semibold text-forest">
                  Donor Dashboard
                </Link>
                {user.role === 'NGO' && (
                  <Link to="/ngo/dashboard" className="rounded-xl px-2 py-1.5 text-sm font-semibold text-forest">
                    NGO Operations Hub
                  </Link>
                )}
                {user.role === 'ADMIN' && (
                  <Link to="/admin" className="rounded-xl px-2 py-1.5 text-sm font-semibold text-forest">
                    Admin & AI Governance
                  </Link>
                )}
                <Link to="/requests" className="rounded-xl px-2 py-1.5 text-sm font-medium text-ink">
                  Requests & Pickups
                </Link>
                <Link to="/profile" className="rounded-xl px-2 py-1.5 text-sm font-medium text-ink">
                  Profile Settings
                </Link>
                <div className="mt-2 flex gap-2">
                  <Link to="/donate" className="btn-primary flex-1 text-center text-xs">
                    Start Donating
                  </Link>
                  <button onClick={handleLogout} className="btn-secondary text-xs text-red-700">
                    Sign Out
                  </button>
                </div>
              </>
            ) : (
              <div className="mt-1 flex gap-2">
                <Link to="/auth" className="btn-secondary flex-1 text-xs">
                  Sign In
                </Link>
                <Link to="/donate" className="btn-primary flex-1 text-xs">
                  Start Donating
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
