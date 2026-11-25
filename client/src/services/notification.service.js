import storage, { STORAGE_KEYS } from './storage';
import { generateId } from '../utils/crypto';
import api from './api';

class NotificationService {
  getAll() {
    return storage.getAll(STORAGE_KEYS.NOTIFICATIONS);
  }

  getUserNotifications(userId) {
    const list = this.getAll();
    return list
      .filter((n) => String(n.userId) === String(userId))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  /**
   * Synchronizes notifications from the backend database into local storage cache
   */
  async syncFromBackend(userId) {
    if (!userId) return;
    try {
      const response = await api.get('/notifications?limit=50');
      const data = response.data?.data || response.data;
      if (data && data.notifications) {
        const backendItems = data.notifications.map((n) => ({
          id: n._id || n.id,
          userId: n.userId?._id || n.userId,
          title: n.title,
          message: n.message,
          type: n.type || 'system',
          isRead: Boolean(n.isRead),
          link: n.link || '',
          emailStatus: n.emailStatus || 'pending',
          createdAt: n.createdAt,
        }));

        // Merge with existing storage items
        const existing = this.getAll().filter((item) => String(item.userId) !== String(userId));
        storage.set(STORAGE_KEYS.NOTIFICATIONS, [...backendItems, ...existing]);
        return data;
      }
    } catch {
      // Offline fallback: keep existing storage
    }
  }

  createNotification({ userId, title, message, type = 'info', link = '' }) {
    const newNotif = {
      id: generateId('notif'),
      userId,
      title,
      message,
      type,
      isRead: false,
      link,
      createdAt: new Date().toISOString(),
    };
    return storage.insert(STORAGE_KEYS.NOTIFICATIONS, newNotif);
  }

  async markAsRead(notificationId) {
    try {
      await api.patch(`/notifications/${notificationId}/read`);
    } catch {
      // Fallback
    }
    return storage.update(STORAGE_KEYS.NOTIFICATIONS, notificationId, {
      isRead: true,
    });
  }

  async markAllAsRead(userId) {
    try {
      await api.patch('/notifications/read-all');
    } catch {
      // Fallback
    }
    const all = this.getAll();
    const updated = all.map((n) => {
      if (String(n.userId) === String(userId)) {
        return { ...n, isRead: true };
      }
      return n;
    });
    storage.set(STORAGE_KEYS.NOTIFICATIONS, updated);
  }

  async deleteNotification(notificationId) {
    try {
      await api.delete(`/notifications/${notificationId}`);
    } catch {
      // Fallback
    }
    return storage.delete(STORAGE_KEYS.NOTIFICATIONS, notificationId);
  }

  async getPreferences() {
    try {
      const res = await api.get('/notifications/preferences');
      return res.data?.data || res.data;
    } catch (e) {
      return null;
    }
  }

  async updatePreferences(preferences) {
    try {
      const res = await api.put('/notifications/preferences', preferences);
      return res.data?.data || res.data;
    } catch (e) {
      throw e;
    }
  }
}

export const notificationService = new NotificationService();
export default notificationService;
