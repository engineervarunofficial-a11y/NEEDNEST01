import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Package,
  Heart,
  Bell,
  CheckCircle2,
  ArrowRight,
  LayoutGrid,
  Inbox,
  Send,
  Clock,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import DonationCard from '../components/DonationCard';
import DashboardShell from '../components/DashboardShell';
import { SkeletonDashboard, EmptyState, ErrorBanner, StatusBadge } from '../components/UIState';

export default function UserDashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch('/api/dashboard/user');
      setData(res);
    } catch (err) {
      setError(err.message || 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleToggleSave = async (listingId) => {
    try {
      const res = await apiFetch(`/api/listings/${listingId}/save`, { method: 'POST' });
      showToast(res.saved ? 'Saved item.' : 'Removed from saved.', 'success');
      await loadDashboard();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <SkeletonDashboard />
      </div>
    );
  }

  const stats = data?.stats || {};
  const myListings = data?.myListings || [];
  const incomingRequests = data?.incomingRequests || [];
  const outgoingRequests = data?.outgoingRequests || [];
  const savedListings = data?.savedListings || [];
  const notifications = data?.notifications || [];
  const completedListings = myListings.filter((l) => l.status === 'COMPLETED');

  // Compute category breakdown from user's own real listings
  const catCounts = myListings.reduce((acc, item) => {
    acc[item.categorySlug] = (acc[item.categorySlug] || 0) + 1;
    return acc;
  }, {});
  const catEntries = Object.entries(catCounts);
  const maxCat = Math.max(1, ...Object.values(catCounts));

  const sidebarItems = [
    { id: 'overview', label: 'Overview', icon: LayoutGrid },
    { id: 'donations', label: 'My Donations', icon: Package, badge: myListings.length },
    { id: 'incoming', label: 'Incoming Requests', icon: Inbox, badge: incomingRequests.length },
    { id: 'outgoing', label: 'Requests Made', icon: Send, badge: outgoingRequests.length },
    { id: 'completed', label: 'Completed', icon: CheckCircle2, badge: completedListings.length },
    { id: 'saved', label: 'Saved Items', icon: Heart, badge: savedListings.length },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: notifications.length },
  ];

  return (
    <DashboardShell
      eyebrow="Donor & Community Hub"
      title={`Welcome, ${user?.name}`}
      subtitle="Track your active listings, incoming pickup requests, saved items, and completed community handovers."
      activeTab={tab}
      onTabChange={setTab}
      sidebarItems={sidebarItems}
      actions={
        <>
          <Link to="/requests" className="btn-secondary py-2.5 text-xs">
            Pickup Coordination
          </Link>
          <Link to="/donate" className="btn-primary py-2.5 text-xs">
            <Plus className="h-3.5 w-3.5" />
            Donate an Item
          </Link>
        </>
      }
      sidebarFooter={
        <div className="rounded-xl bg-cream p-3 text-[11px] text-ink/75">
          <p className="font-semibold text-darkgreen">Total Units Shared</p>
          <p className="mt-1 font-serif text-2xl font-medium text-forest">
            {stats.totalItemsShared ?? 0}
          </p>
          <p className="text-[10px] text-ink/60">Confirmed completed handovers</p>
        </div>
      }
    >
      <ErrorBanner message={error} />

      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {[
          { label: 'My Listings', val: stats.totalListings ?? 0, icon: Package },
          { label: 'Incoming Pending', val: stats.incomingPending ?? 0, icon: Bell },
          { label: 'Active Requests', val: stats.outgoingActive ?? 0, icon: ArrowRight },
          { label: 'Completed', val: stats.completedCount ?? 0, icon: CheckCircle2 },
          { label: 'Saved Items', val: stats.savedCount ?? 0, icon: Heart },
        ].map((card) => (
          <div key={card.label} className="card-surface p-4">
            <card.icon className="h-4 w-4 text-amberink" />
            <p className="mt-2 font-serif text-2xl font-medium text-forest">{card.val}</p>
            <p className="mt-0.5 text-[11px] text-ink/65">{card.label}</p>
          </div>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Category Breakdown Chart */}
          <div className="card-surface p-6">
            <h2 className="font-serif text-xl font-medium text-darkgreen">
              Your Donations by Category
            </h2>
            {catEntries.length === 0 ? (
              <div className="mt-4 rounded-xl bg-cream/70 p-6 text-center text-xs text-ink/65">
                No listings yet. Add your first donation to see your category breakdown.
              </div>
            ) : (
              <div className="mt-5 space-y-3">
                {catEntries.map(([slug, count]) => (
                  <div key={slug}>
                    <div className="flex justify-between text-xs font-medium">
                      <span className="uppercase text-darkgreen">{slug}</span>
                      <span className="text-forest font-semibold">{count}</span>
                    </div>
                    <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-cream">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-freshgreen to-forest transition-all duration-500"
                        style={{ width: `${Math.round((count / maxCat) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-6 border-t border-line pt-4">
              <div className="flex items-center justify-between text-xs">
                <span className="text-ink/70">Active available listings</span>
                <span className="font-semibold text-forest">{stats.activeListings ?? 0}</span>
              </div>
            </div>
          </div>

          {/* Activity Timeline & Notification Panel */}
          <div className="card-surface p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-medium text-darkgreen">
                Recent Activity &amp; Alerts
              </h2>
              <Link to="/notifications" className="text-xs font-semibold text-forest hover:text-amberink">
                View all →
              </Link>
            </div>
            {notifications.length === 0 ? (
              <div className="mt-4 rounded-xl bg-cream/70 p-6 text-center text-xs text-ink/65">
                You&apos;re all caught up—no recent alerts.
              </div>
            ) : (
              <ol className="mt-4 space-y-3 border-l-2 border-mint pl-4">
                {notifications.slice(0, 5).map((n) => (
                  <li key={n.id} className="relative text-xs">
                    <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-paper bg-orange" />
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-darkgreen">{n.title}</p>
                        <p className="mt-0.5 text-ink/70">{n.message}</p>
                        <p className="mt-1 inline-flex items-center gap-1 text-[10px] text-ink/50">
                          <Clock className="h-3 w-3" />
                          {new Date(n.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      {n.link && (
                        <Link to={n.link} className="shrink-0 font-semibold text-forest hover:text-amberink">
                          Open →
                        </Link>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      )}

      {tab === 'donations' &&
        (myListings.length ? (
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {myListings.map((item) => (
              <DonationCard key={item.id} listing={item} onToggleSave={handleToggleSave} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No donations listed yet"
            description="Share food staples, books, clothing, or household essentials with your community."
            action={
              <Link to="/donate" className="btn-primary text-xs">
                Create Your First Listing
              </Link>
            }
          />
        ))}

      {tab === 'incoming' &&
        (incomingRequests.length ? (
          <div className="space-y-3">
            {incomingRequests.map((req) => (
              <div key={req.id} className="card-surface flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                <div>
                  <StatusBadge status={req.status} />
                  <h3 className="mt-1.5 font-serif text-lg text-darkgreen">{req.listing.title}</h3>
                  <p className="text-xs text-ink/70">
                    Requested by <strong>{req.ngo ? req.ngo.name : req.requester.name}</strong> · Qty:{' '}
                    {req.quantityRequested} {req.listing.unit}
                  </p>
                </div>
                <Link to={`/requests/${req.id}`} className="btn-primary py-2 text-xs">
                  Review &amp; Coordinate
                </Link>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState title="No incoming requests" description="When someone requests your listed items, they appear here." />
        ))}

      {tab === 'outgoing' &&
        (outgoingRequests.length ? (
          <div className="space-y-3">
            {outgoingRequests.map((req) => (
              <div key={req.id} className="card-surface flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                <div>
                  <StatusBadge status={req.status} />
                  <h3 className="mt-1.5 font-serif text-lg text-darkgreen">{req.listing.title}</h3>
                  <p className="text-xs text-ink/70">
                    Donor: <strong>{req.listing.donor?.name}</strong> · Qty: {req.quantityRequested} {req.listing.unit}
                  </p>
                </div>
                <Link to={`/requests/${req.id}`} className="btn-secondary py-2 text-xs">
                  Track Pickup
                </Link>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No requests made yet"
            description="Browse the marketplace to request items you or your community need."
            action={
              <Link to="/explore" className="btn-primary text-xs">
                Explore Donations
              </Link>
            }
          />
        ))}

      {tab === 'completed' &&
        (completedListings.length ? (
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {completedListings.map((item) => (
              <DonationCard key={item.id} listing={item} />
            ))}
          </div>
        ) : (
          <EmptyState title="No completed donations yet" description="Completed handovers will appear here along with your impact count." />
        ))}

      {tab === 'saved' &&
        (savedListings.length ? (
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {savedListings.map((item) => (
              <DonationCard key={item.id} listing={item} onToggleSave={handleToggleSave} />
            ))}
          </div>
        ) : (
          <EmptyState title="No saved items" description="Tap the heart icon on any marketplace item to bookmark it here." />
        ))}

      {tab === 'notifications' &&
        (notifications.length ? (
          <div className="space-y-2.5">
            {notifications.map((n) => (
              <div key={n.id} className="card-surface flex items-center justify-between gap-4 p-4 text-xs">
                <div>
                  <p className="font-semibold text-darkgreen">{n.title}</p>
                  <p className="mt-0.5 text-ink/70">{n.message}</p>
                </div>
                {n.link && (
                  <Link to={n.link} className="shrink-0 font-semibold text-forest hover:text-amberink">
                    Open →
                  </Link>
                )}
              </div>
            ))}
            <Link to="/notifications" className="inline-block pt-2 text-xs font-semibold text-forest hover:text-amberink">
              View all notifications →
            </Link>
          </div>
        ) : (
          <EmptyState title="You're all caught up" description="No recent notifications." />
        ))}
    </DashboardShell>
  );
}
