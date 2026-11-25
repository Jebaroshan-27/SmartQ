import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Modal from './Modal';

export default function FirstRunModal() {
  const { hasSuperAdmin, superAdminChecked, initializeSuperAdmin } = useAuth();
  const navigate = useNavigate();

  const [isOpen, setIsOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Open automatically once backend confirms no Super Admin exists in MongoDB Atlas
  useEffect(() => {
    if (superAdminChecked && !hasSuperAdmin && !dismissed) {
      setIsOpen(true);
    } else if (hasSuperAdmin) {
      setIsOpen(false);
    }
  }, [superAdminChecked, hasSuperAdmin, dismissed]);

  if (!superAdminChecked || hasSuperAdmin) return null;

  const handleClose = () => {
    setIsOpen(false);
    setDismissed(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleanEmail = formData.email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!cleanEmail || !formData.password) {
      setError('Please enter a valid email address and password.');
      return;
    }
    if (!emailRegex.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (formData.confirmPassword && formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    try {
      setSubmitting(true);
      await initializeSuperAdmin({
        name: formData.name.trim() || 'Super Administrator',
        email: cleanEmail,
        phone: formData.phone.trim(),
        password: formData.password,
      });
      setIsOpen(false);
      navigate('/super-admin/dashboard');
    } catch (err) {
      setError(err.message || 'Failed to initialize Super Admin.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {/* Persistent First Run Banner */}
      <div className="bg-primary text-on-primary px-4 py-2.5 text-center text-xs sm:text-sm font-label flex flex-wrap items-center justify-center gap-2 sm:gap-3">
        <span>First-run Setup: No Super Admin account has been configured yet.</span>
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="px-3 py-1.5 bg-white text-[#5145CD] rounded-md font-semibold hover:bg-gray-100 transition-colors text-xs cursor-pointer"
        >
          Initialize Super Admin
        </button>
      </div>

      <Modal
        isOpen={isOpen}
        onClose={handleClose}
        title="Initialize First Super Admin Account"
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <p className="font-body text-body-sm text-on-surface-muted">
            Configure the platform's initial Super Admin account. Credentials are validated securely on the backend and stored encrypted in MongoDB Atlas.
          </p>

          {error && (
            <div className="p-3 bg-danger-tint text-danger rounded border border-danger/20 text-body-sm">
              {error}
            </div>
          )}

          <div>
            <label className="block font-label text-label-md text-on-surface mb-1">
              Full Name
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Super Administrator"
              className="w-full h-10 px-3 rounded border border-outline bg-surface-white font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-label text-label-md text-on-surface mb-1">
              Email Address *
            </label>
            <input
              type="email"
              required
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="admin@smartq.com"
              className="w-full h-10 px-3 rounded border border-outline bg-surface-white font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-label text-label-md text-on-surface mb-1">
              Phone Number
            </label>
            <input
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              placeholder="+91 98765 43210"
              className="w-full h-10 px-3 rounded border border-outline bg-surface-white font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-label text-label-md text-on-surface mb-1">
                Password *
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder="Min. 6 characters"
                className="w-full h-10 px-3 rounded border border-outline bg-surface-white font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-label text-label-md text-on-surface mb-1">
                Confirm Password *
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={formData.confirmPassword}
                onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                placeholder="Re-enter password"
                className="w-full h-10 px-3 rounded border border-outline bg-surface-white font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-outline">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center h-10 px-5 rounded bg-primary text-on-primary font-label text-label-md hover:bg-primary-hover transition-colors disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Initializing...' : 'Create Super Admin'}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
