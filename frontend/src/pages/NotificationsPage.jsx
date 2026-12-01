import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCheck, Bell } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { LoadingState, EmptyState, StatusBadge } from '../components/UIState';

export default function NotificationsPage() {
  const { setUnreadNotifications } = useAuth();
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/notifications');
      setItems(res.notifications || []);
      setUnreadNotifications(res.unreadCount || 0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const markRead = async (id) => {
    await apiFetch(`/api/notifications/${id}/read`, { method: 'PATCH' });
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    setUnreadNotifications((c) => Math.max(0, c - 1));
  };

  const markAllRead = async () => {
    await apiFetch('/api/notifications/read-all', { method: 'PATCH' });
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadNotifications(0);
    showToast('All notifications marked as read.', 'success');
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="flex items-center justify-between border-b border-line pb-5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[2px] text-orange">ACTIVITY FEED</p>
          <h1 className="mt-1 font-serif text-3xl font-medium text-darkgreen">Notifications</h1>
        </div>
        {items.some((n) => !n.isRead) && (
          <button onClick={markAllRead} className="btn-secondary py-2 text-xs">
            <CheckCheck className="h-3.5 w-3.5" />
            Mark All Read
          </button>
        )}
      </div>

      <div className="mt-6 space-y-3">
        {loading ? (
          <LoadingState label="Loading notifications..." />
        ) : items.length === 0 ? (
          <EmptyState title="No notifications yet" description="Updates about requests, pickups, and NGO verification appear here." />
        ) : (
          items.map((n) => (
            <div
              key={n.id}
              className={`card-surface flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center ${
                n.isRead ? 'opacity-75' : 'border-forest/35 bg-mint/20'
              }`}
            >
              <div className="flex items-start gap-3">
                <Bell className={`mt-0.5 h-4 w-4 shrink-0 ${n.isRead ? 'text-ink/40' : 'text-orange'}`} />
                <div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={n.type} />
                    <span className="text-[11px] text-ink/50">
                      {new Date(n.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-darkgreen">{n.title}</p>
                  <p className="mt-0.5 text-xs text-ink/75">{n.message}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {n.link && (
                  <Link to={n.link} className="btn-secondary py-1.5 text-xs">
                    Open
                  </Link>
                )}
                {!n.isRead && (
                  <button onClick={() => markRead(n.id)} className="text-xs font-semibold text-forest hover:text-orange">
                    Mark read
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
