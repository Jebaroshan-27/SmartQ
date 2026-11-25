import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function Unauthorized() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const getDashboardPath = () => {
    if (!user) return '/';
    switch (user.role) {
      case 'super_admin':
        return '/super-admin/dashboard';
      case 'org_admin':
        return '/org-admin/dashboard';
      case 'staff':
        return '/staff/dashboard';
      case 'customer':
      default:
        return '/customer/dashboard';
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-surface-ivory p-6">
      <div className="w-full max-w-md bg-surface-white border border-outline rounded-lg p-8 flex flex-col items-center text-center gap-5 shadow-sm">
        <div className="w-16 h-16 rounded-full bg-danger-tint text-danger flex items-center justify-center">
          <span className="material-symbols-outlined text-3xl">lock</span>
        </div>
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Access Denied</h1>
          <p className="font-body text-body-md text-on-surface-muted mt-2">
            You do not have permission to view this section of SmartQ with your current role ({user?.role || 'Guest'}).
          </p>
        </div>
        <div className="flex gap-3 w-full">
          <button
            onClick={() => navigate(-1)}
            className="flex-1 h-11 rounded border border-outline bg-surface-white text-on-surface font-label text-label-md hover:bg-surface-ivory transition-colors"
          >
            Go Back
          </button>
          <Link
            to={getDashboardPath()}
            className="flex-1 h-11 inline-flex items-center justify-center rounded bg-primary text-on-primary font-label text-label-md hover:bg-primary-hover transition-colors"
          >
            My Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
