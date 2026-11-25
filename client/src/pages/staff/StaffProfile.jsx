import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { formatDate } from '../../utils/formatters';

export default function StaffProfile() {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [statusMsg, setStatusMsg] = useState({ text: '', type: '' });

  const handleSave = async (e) => {
    e.preventDefault();
    setStatusMsg({ text: '', type: '' });

    if (password && password.length < 6) {
      setStatusMsg({ text: 'Password must be at least 6 characters.', type: 'error' });
      return;
    }
    if (password && password !== confirmPassword) {
      setStatusMsg({ text: 'Passwords do not match.', type: 'error' });
      return;
    }

    try {
      await updateProfile({ name, phone, password: password || undefined });
      setStatusMsg({ text: 'Staff profile updated successfully.', type: 'success' });
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setStatusMsg({ text: err.message, type: 'error' });
    }
  };

  return (
    <div className="max-w-[720px] mx-auto flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-headline text-2xl font-bold text-on-surface">Staff My Profile</h1>
        <p className="font-body text-body-md text-on-surface-muted">
          View assigned counter parameters and manage your credentials.
        </p>
      </div>

      {statusMsg.text && (
        <div
          className={`p-3 rounded border text-xs font-body ${
            statusMsg.type === 'success'
              ? 'bg-success-tint border-success/30 text-success'
              : 'bg-danger-tint border-danger/30 text-danger'
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      <form onSubmit={handleSave} className="bg-surface-white border border-outline rounded-xl p-6 flex flex-col gap-5 shadow-xs">
        <div className="flex items-center gap-4 pb-4 border-b border-outline">
          <div className="w-14 h-14 rounded-full bg-primary text-on-primary flex items-center justify-center font-bold text-xl uppercase shrink-0">
            {user?.name?.slice(0, 2) || 'ST'}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-title text-lg font-bold text-on-surface truncate">{user?.name}</h3>
            <span className="text-xs text-on-surface-muted block truncate">{user?.email}</span>
            <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-success-tint text-success font-label text-[10px] font-bold uppercase">
              Staff Counter Operator
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-label font-medium mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-10 px-3 rounded border border-outline font-body text-body-sm focus:border-primary focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-label font-medium mb-1">Phone Number</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full h-10 px-3 rounded border border-outline font-body text-body-sm focus:border-primary focus:outline-none"
            />
          </div>
        </div>

        <div className="pt-3 border-t border-outline flex flex-col gap-3">
          <h4 className="font-title text-xs font-bold uppercase text-on-surface-muted">Change Password</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="New password (min 6 chars)"
              className="w-full h-10 px-3 rounded border border-outline font-body text-body-sm focus:border-primary focus:outline-none"
            />
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              className="w-full h-10 px-3 rounded border border-outline font-body text-body-sm focus:border-primary focus:outline-none"
            />
          </div>
        </div>

        <div className="pt-3 border-t border-outline flex justify-end">
          <button
            type="submit"
            className="h-10 px-5 rounded bg-primary text-on-primary font-label text-xs font-semibold hover:bg-primary-hover transition-colors cursor-pointer"
          >
            Save Profile
          </button>
        </div>
      </form>
    </div>
  );
}
