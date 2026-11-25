import React from 'react';
import { NavLink, useNavigate, Link } from 'react-router-dom';
import Logo from '../common/Logo';
import { useAuth } from '../../context/AuthContext';

export default function AppSidebar({ isOpen, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getRoleLinks = () => {
    if (!user) return [];
    switch (user.role) {
      case 'customer':
        return [
          { label: 'Dashboard', path: '/customer/dashboard', icon: 'dashboard' },
          { label: 'Explore Services', path: '/customer/explore', icon: 'explore' },
          { label: 'Book Token', path: '/customer/book', icon: 'add_circle' },
          { label: 'My Tokens', path: '/customer/my-tokens', icon: 'confirmation_number' },
          { label: 'Live Queue Tracking', path: '/customer/tracking', icon: 'sync_alt' },
          { label: 'Booking History', path: '/customer/history', icon: 'history' },
          { label: 'Notifications', path: '/customer/notifications', icon: 'notifications' },
          { label: 'Help & Support', path: '/customer/support', icon: 'help' },
          { label: 'My Profile', path: '/customer/profile', icon: 'person' },
        ];
      case 'staff':
        return [
          { label: 'Dashboard', path: '/staff/dashboard', icon: 'dashboard' },
          { label: 'Queue Management', path: '/staff/queue', icon: 'queue' },
          { label: 'Token Management', path: '/staff/tokens', icon: 'confirmation_number' },
          { label: 'Counter Management', path: '/staff/counters', icon: 'table_restaurant' },
          { label: 'Service Management', path: '/staff/services', icon: 'room_service' },
          { label: 'Help & Support', path: '/staff/support', icon: 'help' },
          { label: 'My Profile', path: '/staff/profile', icon: 'person' },
        ];
      case 'org_admin':
        return [
          { label: 'Dashboard', path: '/org-admin/dashboard', icon: 'dashboard' },
          { label: 'Branch Management', path: '/org-admin/branches', icon: 'store' },
          { label: 'Staff Management', path: '/org-admin/staff', icon: 'group' },
          { label: 'Customer Management', path: '/org-admin/customers', icon: 'people' },
          { label: 'Reports & Analytics', path: '/org-admin/reports', icon: 'analytics' },
          { label: 'Subscription & Usage', path: '/org-admin/subscription', icon: 'credit_card' },
          { label: 'Organization Settings', path: '/org-admin/settings', icon: 'settings' },
          { label: 'Help & Support', path: '/org-admin/support', icon: 'help' },
          { label: 'My Profile', path: '/org-admin/profile', icon: 'person' },
        ];
      case 'super_admin':
        return [
          { label: 'Dashboard', path: '/super-admin/dashboard', icon: 'dashboard' },
          { label: 'Organizations', path: '/super-admin/organizations', icon: 'domain' },
          { label: 'Organization Approvals', path: '/super-admin/approvals', icon: 'verified' },
          { label: 'Subscription & Tokens', path: '/super-admin/subscriptions', icon: 'credit_card' },
          { label: 'Branch Management', path: '/super-admin/branches', icon: 'store' },
          { label: 'User Management', path: '/super-admin/users', icon: 'people' },
          { label: 'Service Categories', path: '/super-admin/categories', icon: 'category' },
          { label: 'Reports & Analytics', path: '/super-admin/reports', icon: 'analytics' },
          { label: 'Support Management', path: '/super-admin/support', icon: 'support_agent' },
          { label: 'Platform Settings', path: '/super-admin/settings', icon: 'settings' },
          { label: 'My Profile', path: '/super-admin/profile', icon: 'person' },
        ];
      default:
        return [];
    }
  };

  const roleBadge = () => {
    switch (user?.role) {
      case 'super_admin':
        return { label: 'Super Admin', bg: 'bg-primary-tint text-primary' };
      case 'org_admin':
        return { label: 'Org Admin', bg: 'bg-accent-violet/20 text-deep-indigo' };
      case 'staff':
        return { label: 'Staff Counter', bg: 'bg-success-tint text-success' };
      case 'customer':
      default:
        return { label: 'Customer', bg: 'bg-surface-lavender text-primary' };
    }
  };

  const badge = roleBadge();
  const links = getRoleLinks();

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-surface-dark/40 lg:hidden backdrop-blur-xs"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar container */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 max-w-[82vw] bg-sidebar border-r border-outline p-4 flex flex-col justify-between transition-transform duration-200 ease-out lg:translate-x-0 lg:sticky lg:top-0 h-[100dvh] lg:h-screen lg:shrink-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col gap-6 overflow-y-auto">
          {/* Header */}
          <div className="flex items-center justify-between px-2 pt-1">
            <Logo to="/" />
            <button
              onClick={onClose}
              aria-label="Close sidebar"
              className="lg:hidden w-9 h-9 rounded-lg border border-outline flex items-center justify-center text-on-surface hover:bg-surface-ivory cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>

          {/* User Role Tag */}
          <div className="px-2">
            <div className="p-3 bg-surface-ivory border border-outline rounded-lg flex items-center justify-between">
              <div className="flex flex-col min-w-0">
                <span className="font-title text-sm font-semibold text-on-surface truncate">
                  {user?.name || 'User'}
                </span>
                <span className="font-body text-xs text-on-surface-muted truncate">
                  {user?.email || ''}
                </span>
              </div>
              <span className={`text-[10px] font-label font-bold px-2 py-0.5 rounded-full ${badge.bg}`}>
                {badge.label}
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="flex flex-col gap-1 px-1">
            {links.map((link) => (
              <NavLink
                key={link.path}
                to={link.path}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded font-label text-label-md transition-colors duration-state-change ${
                    isActive
                      ? 'bg-surface-lavender text-primary font-medium'
                      : 'text-on-surface-muted hover:bg-surface-ivory hover:text-on-surface'
                  }`
                }
              >
                <span className="material-symbols-outlined text-[20px]">{link.icon}</span>
                <span>{link.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Bottom Actions */}
        <div className="pt-4 border-t border-outline flex flex-col gap-2 px-1">
          <Link
            to="/"
            onClick={onClose}
            className="flex items-center gap-3 px-3 py-2.5 rounded text-on-surface-muted hover:bg-surface-ivory hover:text-on-surface font-label text-label-md transition-colors duration-state-change w-full text-left"
          >
            <span className="material-symbols-outlined text-[20px]">public</span>
            <span>Visit Website</span>
          </Link>
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-3 py-2.5 rounded text-danger hover:bg-danger-tint font-label text-label-md transition-colors duration-state-change w-full text-left cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">logout</span>
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
