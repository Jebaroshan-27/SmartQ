import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Logo from '../common/Logo';
import ThemeToggle from '../common/ThemeToggle';
import { useAuth } from '../../context/AuthContext';

export default function PublicHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const dropdownRef = useRef(null);

  // Close profile dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setProfileDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close dropdown on route change
  useEffect(() => {
    setProfileDropdownOpen(false);
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const navLinks = [
    { label: 'Home', path: '/' },
    { label: 'Explore Services', path: '/explore' },
    { label: 'How It Works', path: '/how-it-works' },
    { label: 'About Us', path: '/about' },
    { label: 'Contact', path: '/contact' },
  ];

  const getRoleDashboardInfo = () => {
    if (!user) return { label: 'Dashboard', path: '/login' };
    switch (user.role) {
      case 'super_admin':
        return { label: 'Super Admin Dashboard', path: '/super-admin/dashboard' };
      case 'org_admin':
        return { label: 'Organization Admin Dashboard', path: '/org-admin/dashboard' };
      case 'staff':
        return { label: 'Staff Dashboard', path: '/staff/dashboard' };
      case 'customer':
      default:
        return { label: 'Customer Dashboard', path: '/customer/dashboard' };
    }
  };

  const getRoleProfilePath = () => {
    if (!user) return '/login';
    switch (user.role) {
      case 'super_admin':
        return '/super-admin/profile';
      case 'org_admin':
        return '/org-admin/profile';
      case 'staff':
        return '/staff/profile';
      case 'customer':
      default:
        return '/customer/profile';
    }
  };

  const getRoleSettingsPath = () => {
    if (!user) return null;
    if (user.role === 'super_admin') return '/super-admin/settings';
    if (user.role === 'org_admin') return '/org-admin/settings';
    return null;
  };

  const getRoleDisplayName = (role) => {
    switch (role) {
      case 'super_admin':
        return 'Super Admin';
      case 'org_admin':
        return 'Org Admin';
      case 'staff':
        return 'Staff Member';
      case 'customer':
      default:
        return 'Customer';
    }
  };

  const handleLogout = () => {
    logout();
    setProfileDropdownOpen(false);
    navigate('/');
  };

  const dashboardInfo = getRoleDashboardInfo();
  const profilePath = getRoleProfilePath();
  const settingsPath = getRoleSettingsPath();

  return (
    <header className="sticky top-0 z-40 bg-surface-ivory border-b border-outline">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3 sm:gap-6">
        {/* Left: SmartQ Logo */}
        <Logo to="/" />

        {/* Center: Desktop Navigation */}
        <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-8">
          {navLinks.map((link) => {
            const isActive = location.pathname === link.path;
            return (
              <Link
                key={link.path}
                to={link.path}
                className={`relative py-5 font-label text-label-md transition-colors duration-state-change ease-state-change ${
                  isActive
                    ? 'text-primary font-medium'
                    : 'text-on-surface-muted hover:text-on-surface'
                }`}
              >
                <span>{link.label}</span>
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary"></span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right: Auth / Authenticated User Controls */}
        <div className="hidden lg:flex items-center gap-3">
          <ThemeToggle showLabel={false} />
          {user ? (
            /* Logged-In State */
            <div className="flex items-center gap-3">
              {/* Role-Specific Dashboard Button */}
              <Link
                to={dashboardInfo.path}
                className="inline-flex items-center gap-2 h-10 px-4 rounded bg-primary text-on-primary font-label text-label-md hover:bg-primary-hover shadow-sm transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-[18px]">dashboard</span>
                <span>{dashboardInfo.label}</span>
              </Link>

              {/* Profile Icon with Dropdown Menu */}
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                  className="w-10 h-10 rounded-full bg-surface-lavender text-primary font-label text-label-md border border-outline hover:border-primary flex items-center justify-center cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  aria-expanded={profileDropdownOpen}
                  aria-haspopup="true"
                  aria-label="User profile menu"
                >
                  <span className="font-semibold text-sm">
                    {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                  </span>
                </button>

                {/* Profile Dropdown */}
                {profileDropdownOpen && (
                  <div
                    className="absolute right-0 mt-2 w-64 bg-surface-white border border-outline rounded-xl shadow-lg py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150"
                    role="menu"
                  >
                    {/* User Summary Header */}
                    <div className="px-4 py-3 border-b border-outline/70">
                      <p className="font-title text-sm font-semibold text-on-surface truncate">
                        {user.name || 'User'}
                      </p>
                      <p className="font-body text-xs text-on-surface-muted truncate mt-0.5">
                        {user.email}
                      </p>
                      <span className="inline-flex items-center mt-2 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-surface-lavender text-primary uppercase tracking-wider">
                        {getRoleDisplayName(user.role)}
                      </span>
                    </div>

                    {/* Menu Actions */}
                    <div className="py-1">
                      <Link
                        to={dashboardInfo.path}
                        onClick={() => setProfileDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 font-label text-sm text-on-surface hover:bg-surface-ivory hover:text-primary transition-colors"
                        role="menuitem"
                      >
                        <span className="material-symbols-outlined text-[18px]">dashboard</span>
                        <span>Dashboard</span>
                      </Link>

                      <Link
                        to={profilePath}
                        onClick={() => setProfileDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 font-label text-sm text-on-surface hover:bg-surface-ivory hover:text-primary transition-colors"
                        role="menuitem"
                      >
                        <span className="material-symbols-outlined text-[18px]">person</span>
                        <span>My Profile</span>
                      </Link>

                      {settingsPath && (
                        <Link
                          to={settingsPath}
                          onClick={() => setProfileDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 font-label text-sm text-on-surface hover:bg-surface-ivory hover:text-primary transition-colors"
                          role="menuitem"
                        >
                          <span className="material-symbols-outlined text-[18px]">settings</span>
                          <span>Settings</span>
                        </Link>
                      )}
                    </div>

                    {/* Logout Option */}
                    <div className="pt-1 border-t border-outline/70">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-4 py-2 font-label text-sm text-danger hover:bg-danger-tint transition-colors text-left cursor-pointer"
                        role="menuitem"
                      >
                        <span className="material-symbols-outlined text-[18px]">logout</span>
                        <span>Logout</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Logged-Out State */
            <div className="flex items-center gap-3">
              <Link
                to="/login"
                className="inline-flex items-center justify-center h-10 px-4 rounded border border-outline bg-surface-white font-label text-label-md text-on-surface hover:border-primary hover:text-primary transition-colors duration-state-change"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center justify-center h-10 px-5 rounded bg-primary text-on-primary font-label text-label-md hover:bg-primary-hover shadow-sm transition-colors duration-state-change"
              >
                Register
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Actions: Theme Toggle & Hamburger */}
        <div className="flex items-center gap-2 lg:hidden shrink-0">
          <ThemeToggle showLabel={false} />
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="w-10 h-10 rounded-lg border border-outline bg-surface-white flex items-center justify-center text-on-surface hover:bg-surface-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer transition-colors"
            aria-label="Toggle navigation menu"
          >
            <span className="material-symbols-outlined text-2xl">
              {mobileMenuOpen ? 'close' : 'menu'}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-outline bg-surface-white px-4 sm:px-6 py-4 flex flex-col gap-3 max-h-[calc(100dvh-64px)] overflow-y-auto shadow-lg">
          {navLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              onClick={() => setMobileMenuOpen(false)}
              className={`py-2 font-label text-label-md ${
                location.pathname === link.path
                  ? 'text-primary font-medium'
                  : 'text-on-surface-muted hover:text-on-surface'
              }`}
            >
              {link.label}
            </Link>
          ))}

          <div className="pt-3 border-t border-outline flex flex-col gap-2">
            {user ? (
              /* Mobile Logged-In State */
              <>
                <div className="p-3 bg-surface-ivory rounded-lg border border-outline mb-1">
                  <div className="font-semibold text-sm text-on-surface">{user.name}</div>
                  <div className="text-xs text-on-surface-muted">{user.email}</div>
                  <div className="mt-1.5 inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-surface-lavender text-primary">
                    {getRoleDisplayName(user.role)}
                  </div>
                </div>

                <Link
                  to={dashboardInfo.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex items-center justify-center gap-2 h-10 rounded bg-primary text-on-primary font-label text-label-md"
                >
                  <span className="material-symbols-outlined text-[18px]">dashboard</span>
                  <span>{dashboardInfo.label}</span>
                </Link>

                <Link
                  to={profilePath}
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex items-center justify-center gap-2 h-10 rounded border border-outline font-label text-label-md text-on-surface hover:bg-surface-ivory"
                >
                  <span className="material-symbols-outlined text-[18px]">person</span>
                  <span>My Profile</span>
                </Link>

                {settingsPath && (
                  <Link
                    to={settingsPath}
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex items-center justify-center gap-2 h-10 rounded border border-outline font-label text-label-md text-on-surface hover:bg-surface-ivory"
                  >
                    <span className="material-symbols-outlined text-[18px]">settings</span>
                    <span>Settings</span>
                  </Link>
                )}

                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center justify-center gap-2 h-11 rounded-lg border border-danger/30 text-danger hover:bg-danger-tint font-label text-label-md mt-1 cursor-pointer transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]">logout</span>
                  <span>Logout</span>
                </button>
              </>
            ) : (
              /* Mobile Logged-Out State */
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex items-center justify-center h-11 rounded-lg border border-outline bg-surface-white font-label text-label-md text-on-surface hover:bg-surface-ivory transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex items-center justify-center h-11 rounded-lg bg-primary text-on-primary font-label text-label-md hover:bg-primary-hover transition-colors"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
