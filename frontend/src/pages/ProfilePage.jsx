import React, { useState } from 'react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ErrorBanner, StatusBadge } from '../components/UIState';

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.profile?.phone || '');
  const [city, setCity] = useState(user?.profile?.city || '');
  const [stateVal, setStateVal] = useState(user?.profile?.state || '');
  const [address, setAddress] = useState(user?.profile?.address || '');
  const [bio, setBio] = useState(user?.profile?.bio || '');
  const [notifyInApp, setNotifyInApp] = useState(user?.profile?.notifyInApp ?? true);
  const [notifyEmail, setNotifyEmail] = useState(user?.profile?.notifyEmail ?? false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await apiFetch('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          name,
          phone,
          city,
          state: stateVal,
          address,
          bio,
          notifyInApp,
          notifyEmail,
        }),
      });
      await refreshUser();
      showToast('Profile and notification preferences updated.', 'success');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/auth/password', {
        method: 'PATCH',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      showToast('Password updated.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[2px] text-orange">ACCOUNT SETTINGS</p>
          <h1 className="mt-1 font-serif text-3xl font-medium text-darkgreen">Your Profile</h1>
        </div>
        <StatusBadge status={user?.role} />
      </div>

      <div className="mt-6 space-y-6">
        <form onSubmit={handleSaveProfile} className="card-surface space-y-4 p-6 sm:p-8">
          <ErrorBanner message={error} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">Full Name</label>
              <input required value={name} onChange={(e) => setName(e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Email</label>
              <input disabled value={user?.email || ''} className="input-field bg-cream/60 opacity-75" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Phone</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">City</label>
              <input value={city} onChange={(e) => setCity(e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">State</label>
              <input value={stateVal} onChange={(e) => setStateVal(e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Pickup Address (kept private)</label>
              <input value={address} onChange={(e) => setAddress(e.target.value)} className="input-field" />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Short Bio</label>
            <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} className="input-field" />
          </div>

          <div className="space-y-2 rounded-xl bg-cream/70 p-4 text-xs">
            <p className="font-bold text-darkgreen">Notification Preferences</p>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={notifyInApp}
                onChange={(e) => setNotifyInApp(e.target.checked)}
                className="h-4 w-4 accent-forest"
              />
              Enable in-app notifications for requests & pickup updates
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={notifyEmail}
                onChange={(e) => setNotifyEmail(e.target.checked)}
                className="h-4 w-4 accent-forest"
              />
              Enable email notifications (delivered when SMTP is configured)
            </label>
          </div>

          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </form>

        <form onSubmit={handlePasswordChange} className="card-surface space-y-4 p-6 sm:p-8">
          <h2 className="font-serif text-xl font-medium text-darkgreen">Change Password</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">Current Password</label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">New Password (min 8 chars)</label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="input-field"
              />
            </div>
          </div>
          <button type="submit" className="btn-secondary text-xs">
            Update Password
          </button>
        </form>
      </div>
    </div>
  );
}
