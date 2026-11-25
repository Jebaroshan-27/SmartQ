/**
 * Centralized LocalStorage Service for SmartQ
 * Follows repository abstraction pattern for future MongoDB / Express migration.
 * Emits reactive events on changes for instant multi-component updates.
 */

export const STORAGE_KEYS = {
  USERS: 'smartq_users',
  ORGANIZATIONS: 'smartq_organizations',
  BRANCHES: 'smartq_branches',
  SERVICES: 'smartq_services',
  CATEGORIES: 'smartq_categories',
  STAFF_ASSIGNMENTS: 'smartq_staff_assignments',
  COUNTERS: 'smartq_counters',
  TOKENS: 'smartq_tokens',
  NOTIFICATIONS: 'smartq_notifications',
  SUPPORT_TICKETS: 'smartq_support_tickets',
  SETTINGS: 'smartq_settings',
  ACTIVITY_LOGS: 'smartq_activity_logs',
  SESSION: 'smartq_session',
};

class StorageService {
  constructor() {
    this.listeners = new Set();
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', (e) => {
        if (e.key && e.key.startsWith('smartq_')) {
          this.notify(e.key, 'external');
        }
      });
    }
  }

  // Subscribe to storage changes in React components
  subscribe(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  notify(key, action, data = null) {
    const eventPayload = { key, action, data, timestamp: Date.now() };
    this.listeners.forEach((cb) => {
      try {
        cb(eventPayload);
      } catch (err) {
        console.error('Storage listener error:', err);
      }
    });

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('smartq_storage_change', { detail: eventPayload })
      );
    }
  }

  // Safe read from LocalStorage
  get(key, defaultValue = null) {
    try {
      const item = localStorage.getItem(key);
      if (item === null || item === undefined || item === '') {
        return defaultValue;
      }
      return JSON.parse(item);
    } catch (e) {
      console.warn(`Error reading key "${key}" from localStorage:`, e);
      return defaultValue;
    }
  }

  // Safe write to LocalStorage
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      this.notify(key, 'set', value);
      return true;
    } catch (e) {
      console.error(`Error writing key "${key}" to localStorage:`, e);
      return false;
    }
  }

  // Remove key from LocalStorage
  remove(key) {
    try {
      localStorage.removeItem(key);
      this.notify(key, 'remove');
      return true;
    } catch (e) {
      console.error(`Error removing key "${key}" from localStorage:`, e);
      return false;
    }
  }

  // CRUD Operations on Array Stores
  getAll(key) {
    const data = this.get(key, []);
    return Array.isArray(data) ? data : [];
  }

  getById(key, id) {
    const list = this.getAll(key);
    return list.find((item) => String(item.id) === String(id)) || null;
  }

  insert(key, record) {
    const list = this.getAll(key);
    const updated = [record, ...list];
    this.set(key, updated);
    this.notify(key, 'insert', record);
    return record;
  }

  update(key, id, partialUpdates) {
    const list = this.getAll(key);
    let updatedRecord = null;
    const updatedList = list.map((item) => {
      if (String(item.id) === String(id)) {
        updatedRecord = {
          ...item,
          ...partialUpdates,
          updatedAt: new Date().toISOString(),
        };
        return updatedRecord;
      }
      return item;
    });
    if (updatedRecord) {
      this.set(key, updatedList);
      this.notify(key, 'update', updatedRecord);
    }
    return updatedRecord;
  }

  delete(key, id) {
    const list = this.getAll(key);
    const filtered = list.filter((item) => String(item.id) !== String(id));
    if (filtered.length !== list.length) {
      this.set(key, filtered);
      this.notify(key, 'delete', { id });
      return true;
    }
    return false;
  }

  // Query filter helper
  query(key, filterFn) {
    const list = this.getAll(key);
    return typeof filterFn === 'function' ? list.filter(filterFn) : list;
  }
}

export const storage = new StorageService();
export default storage;
