import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import notificationService from '../../services/notification.service';
import storage, { STORAGE_KEYS } from '../../services/storage';
import { formatDateTime } from '../../utils/formatters';

export default function Notifications() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState('all'); // 'all' | 'unread'

  const loadNotifs = () => {
    if (user) {
      setNotifications(notificationService.getUserNotifications(user.id));
    }
  };

  useEffect(() => {
    loadNotifs();
    if (user?.id) {
      notificationService.syncFromBackend(user.id);
    }
    const unsub = storage.subscribe(({ key }) => {
      if (key === STORAGE_KEYS.NOTIFICATIONS) loadNotifs();
    });
    return () => unsub();
  }, [user]);

  const handleMarkAllRead = () => {
    if (user) {
      notificationService.markAllAsRead(user.id);
      loadNotifs();
    }
  };

  const handleClick = (notif) => {
    notificationService.markAsRead(notif.id);
    loadNotifs();
    if (notif.link) {
      navigate(notif.link);
    }
  };

  const filtered = filter === 'unread' ? notifications.filter((n) => !n.isRead) : notifications;

  return (
    <div className="flex flex-col gap-6 max-w-[800px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-2xl font-bold text-on-surface">Notifications</h1>
          <p className="font-body text-body-md text-on-surface-muted">
            Stay updated with your queue turn notifications and system alerts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setFilter(filter === 'all' ? 'unread' : 'all')}
            className="h-10 px-3.5 rounded-lg border border-outline bg-surface-white font-label text-xs font-semibold text-on-surface hover:bg-surface-ivory cursor-pointer transition-colors"
          >
            {filter === 'all' ? 'Show Unread Only' : 'Show All'}
          </button>
          {notifications.some((n) => !n.isRead) && (
            <button
              onClick={handleMarkAllRead}
              className="h-10 px-3.5 rounded-lg bg-primary text-on-primary font-label text-xs font-semibold hover:bg-primary-hover transition-colors cursor-pointer"
            >
              Mark All as Read
            </button>
          )}
        </div>
      </div>

      <div className="bg-surface-white border border-outline rounded-xl p-4 sm:p-6 flex flex-col gap-3 shadow-xs">
        {filtered.length === 0 ? (
          <div className="py-12 text-center text-on-surface-muted font-body text-sm">
            No notifications available.
          </div>
        ) : (
          filtered.map((n) => (
            <div
              key={n.id}
              onClick={() => handleClick(n)}
              className={`p-4 rounded-xl border transition-all cursor-pointer flex items-start gap-4 ${
                n.isRead
                  ? 'bg-surface-white border-outline hover:border-outline-hover'
                  : 'bg-surface-lavender/40 border-primary/30 ring-1 ring-primary/10'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                  n.type === 'queue_update'
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-lavender text-primary'
                }`}
              >
                <span className="material-symbols-outlined text-[20px]">
                  {n.type === 'queue_update' ? 'campaign' : 'notifications'}
                </span>
              </div>

              <div className="flex-1 flex flex-col gap-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-title text-sm font-semibold text-on-surface">
                    {n.title}
                  </span>
                  <span className="text-[11px] text-on-surface-muted font-body shrink-0">
                    {formatDateTime(n.createdAt)}
                  </span>
                </div>
                <p className="font-body text-xs text-on-surface-muted leading-relaxed">
                  {n.message}
                </p>
                {n.link && (
                  <span className="text-[11px] font-label font-semibold text-primary mt-1 hover:underline">
                    View Queue &rarr;
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
