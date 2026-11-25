import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { formatDate } from '../../utils/formatters';

export default function CustomerProfile() {
  const { user, updateProfile } = useAuth();
  const [formData, setFormData] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    password: '',
    confirmPassword: '',
  });
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (formData.password && formData.password.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (formData.password && formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    try {
      setLoading(true);
      await updateProfile({
        name: formData.name,
        phone: formData.phone,
        password: formData.password || undefined,
      });
      setSuccess('Profile updated successfully in LocalStorage.');
      setFormData({ ...formData, password: '', confirmPassword: '' });
    } catch (err) {
      setError(err.message || 'Failed to update profile.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-[720px] mx-auto flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-headline text-2xl font-bold text-on-surface">My Profile</h1>
        <p className="font-body text-body-md text-on-surface-muted">
          Manage your personal information, contact phone, and security credentials.
        </p>
      </div>

      {success && (
        <div className="p-3.5 rounded border border-success/30 bg-success-tint text-success font-body text-body-sm flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px]">check_circle</span>
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded border border-danger/30 bg-danger-tint text-danger font-body text-body-sm">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-surface-white border border-outline rounded-xl p-6 sm:p-8 flex flex-col gap-6 shadow-xs"
      >
        <div className="flex items-center gap-4 pb-6 border-b border-outline">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-primary text-on-primary font-headline text-xl sm:text-2xl font-bold flex items-center justify-center uppercase shrink-0">
            {user?.name?.slice(0, 2) || 'SQ'}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-title text-lg font-bold text-on-surface truncate">{user?.name}</h3>
            <span className="text-xs text-on-surface-muted font-body block truncate">{user?.email}</span>
            <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-surface-lavender text-primary font-label text-[10px] font-bold uppercase">
              Role: {user?.role}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="font-label text-label-md text-on-surface">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full h-11 px-3.5 rounded-lg border border-outline bg-surface-white font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-label text-label-md text-on-surface">
              Email Address (Account ID)
            </label>
            <input
              type="email"
              disabled
              value={user?.email || ''}
              className="w-full h-11 px-3.5 rounded-lg border border-outline bg-surface-ivory font-body text-body-md text-on-surface-muted cursor-not-allowed"
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="font-label text-label-md text-on-surface">
            Phone Number
          </label>
          <input
            type="tel"
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            placeholder="+1 234 567 8900"
            className="w-full h-11 px-3.5 rounded-lg border border-outline bg-surface-white font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
          />
        </div>

        <div className="pt-4 border-t border-outline flex flex-col gap-4">
          <h4 className="font-title text-sm font-semibold text-on-surface">
            Change Password (leave blank to keep current)
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="font-label text-label-md text-on-surface">
                New Password
              </label>
              <input
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder="Min. 6 chars"
                className="w-full h-11 px-3.5 rounded-lg border border-outline bg-surface-white font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="font-label text-label-md text-on-surface">
                Confirm New Password
              </label>
              <input
                type="password"
                value={formData.confirmPassword}
                onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                placeholder="Re-enter password"
                className="w-full h-11 px-3.5 rounded-lg border border-outline bg-surface-white font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-outline flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
          <span className="text-xs text-on-surface-muted text-center sm:text-left">
            Joined {formatDate(user?.createdAt)}
          </span>
          <button
            type="submit"
            disabled={loading}
            className="w-full sm:w-auto h-11 px-6 rounded-lg bg-primary text-on-primary font-label text-label-md font-semibold hover:bg-primary-hover transition-colors cursor-pointer disabled:opacity-60"
          >
            {loading ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
