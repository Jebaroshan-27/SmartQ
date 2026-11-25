import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import ThemeToggle from '../common/ThemeToggle';
import notificationService from '../../services/notification.service';
import storage, { STORAGE_KEYS } from '../../services/storage';
import { formatTime } from '../../utils/formatters';

export default function AppHeader({ onOpenSidebar, pageTitle = 'Dashboard' }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  const loadNotifications = () => {
    if (user) {
      setNotifications(notificationService.getUserNotifications(user.id));
    }
  };

  useEffect(() => {
    loadNotifications();
    if (user?.id) {
      notificationService.syncFromBackend(user.id);
    }
    const unsub = storage.subscribe(({ key }) => {
      if (key === STORAGE_KEYS.NOTIFICATIONS) {
        loadNotifications();
      }
    });
    return () => unsub();
  }, [user]);

  // Click outside listener
  useEffect(() => {
    const handleOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifMenu(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleMarkAllRead = () => {
    if (user) {
      notificationService.markAllAsRead(user.id);
      loadNotifications();
    }
  };

  const getProfilePath = () => {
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

  return (
    <header className="sticky top-0 z-30 bg-sidebar border-b border-outline h-16 px-3 sm:px-4 lg:px-8 flex items-center justify-between gap-2 sm:gap-4">
      {/* Left: Mobile Menu Toggle & Page Title */}
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
        <button
          onClick={onOpenSidebar}
          className="lg:hidden w-10 h-10 rounded-lg border border-outline flex items-center justify-center text-on-surface hover:bg-surface-ivory cursor-pointer shrink-0 transition-colors"
          aria-label="Open sidebar"
        >
          <span className="material-symbols-outlined text-[20px]">menu</span>
        </button>
        <h1 className="font-headline text-base sm:text-xl font-semibold text-on-surface truncate">
          {pageTitle}
        </h1>
      </div>

      {/* Right: Visit Website, Theme Toggle, Notification Bell & Profile Dropdown */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <Link
          to="/"
          className="hidden sm:inline-flex items-center gap-1.5 h-10 px-3 rounded-lg border border-outline bg-surface-white text-on-surface hover:bg-surface-ivory font-label text-xs font-medium transition-colors"
          title="Visit Public Website (Preserves Session)"
        >
          <span className="material-symbols-outlined text-[16px]">public</span>
          <span>Visit Website</span>
        </Link>

        {/* Theme Toggle */}
        <ThemeToggle showLabel={false} />

        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => setShowNotifMenu(!showNotifMenu)}
            className="relative w-10 h-10 rounded-full border border-outline flex items-center justify-center text-on-surface-muted hover:text-on-surface hover:bg-surface-ivory transition-colors cursor-pointer"
            aria-label="View notifications"
          >
            <span className="material-symbols-outlined text-[22px]">notifications</span>
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-primary ring-2 ring-surface-white" />
            )}
          </button>

          {showNotifMenu && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 max-w-[calc(100vw-2rem)] bg-surface-white border border-outline rounded-xl shadow-lg p-4 z-50">
              <div className="flex items-center justify-between pb-3 border-b border-outline mb-3">
                <span className="font-title text-sm font-semibold text-on-surface">
                  Notifications ({unreadCount} unread)
                </span>
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    className="text-xs font-label text-primary hover:underline cursor-pointer"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              <div className="flex flex-col gap-2 max-h-72 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="py-6 text-center text-body-sm text-on-surface-muted">
                    No notifications yet.
                  </div>
                ) : (
                  notifications.slice(0, 8).map((notif) => (
                    <div
                      key={notif.id}
                      onClick={() => {
                        notificationService.markAsRead(notif.id);
                        if (notif.link) {
                          setShowNotifMenu(false);
                          navigate(notif.link);
                        }
                      }}
                      className={`p-3 rounded-lg border text-left cursor-pointer transition-colors ${
                        notif.isRead
                          ? 'bg-surface-white border-outline/60'
                          : 'bg-surface-lavender/50 border-primary/20'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-label text-xs font-semibold text-on-surface">
                          {notif.title}
                        </span>
                        <span className="text-[10px] text-on-surface-muted">
                          {formatTime(notif.createdAt)}
                        </span>
                      </div>
                      <p className="font-body text-xs text-on-surface-muted line-clamp-2">
                        {notif.message}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Profile Menu */}
        <div className="relative" ref={profileRef}>
          <button
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            className="flex items-center gap-2 p-1.5 rounded-full border border-outline hover:bg-surface-ivory transition-colors cursor-pointer"
          >
            <div className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center font-label text-xs font-semibold uppercase">
              {user?.name?.slice(0, 2) || 'SQ'}
            </div>
            <span className="hidden sm:inline font-label text-sm text-on-surface pr-1">
              {user?.name?.split(' ')[0] || 'User'}
            </span>
            <span className="material-symbols-outlined text-[16px] text-on-surface-muted hidden sm:inline">
              expand_more
            </span>
          </button>

          {showProfileMenu && (
            <div className="absolute right-0 mt-2 w-52 bg-surface-white border border-outline rounded-xl shadow-lg p-2 z-50">
              <div className="px-3 py-2 border-b border-outline mb-1">
                <span className="block font-title text-xs font-semibold text-on-surface truncate">
                  {user?.name}
                </span>
                <span className="block font-body text-[11px] text-on-surface-muted truncate">
                  {user?.email}
                </span>
              </div>
              <Link
                to={getProfilePath()}
                onClick={() => setShowProfileMenu(false)}
                className="flex items-center gap-2 px-3 py-2 text-xs font-label text-on-surface hover:bg-surface-ivory rounded transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">person</span>
                <span>My Profile</span>
              </Link>
              <button
                onClick={() => {
                  setShowProfileMenu(false);
                  logout();
                  navigate('/');
                }}
                className="flex items-center gap-2 px-3 py-2 text-xs font-label text-danger hover:bg-danger-tint rounded transition-colors w-full text-left cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">logout</span>
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
