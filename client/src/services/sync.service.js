import api from './api';
import storage, { STORAGE_KEYS } from './storage';
import { getSocket } from './socket';

class SyncService {
  constructor() {
    this.isInitialized = false;
  }

  // Normalize Mongo document _id to id so frontend components continue working seamlessly
  normalizeDoc(doc) {
    if (!doc || typeof doc !== 'object') return doc;
    const res = Array.isArray(doc) ? [...doc] : { ...doc };
    if (!Array.isArray(res) && res._id && !res.id) {
      res.id = res._id.toString();
    }
    return res;
  }

  normalizeList(list) {
    if (!Array.isArray(list)) return [];
    return list.map((item) => this.normalizeDoc(item));
  }

  // Initialize and synchronize all collections from MongoDB Atlas
  async initSync() {
    let hasSuperAdmin = null;
    try {
      // 1. Check Super Admin status from MongoDB Atlas
      const superAdminRes = await api.get('/auth/super-admin/check').catch(() => null);
      if (superAdminRes?.data !== undefined) {
        hasSuperAdmin = Boolean(superAdminRes.data.hasSuperAdmin);
        const users = storage.getAll(STORAGE_KEYS.USERS);

        if (hasSuperAdmin) {
          if (!users.some((u) => u.role === 'super_admin')) {
            storage.insert(STORAGE_KEYS.USERS, {
              id: 'super_admin_verified',
              name: 'Super Administrator',
              role: 'super_admin',
              status: 'active',
            });
          }
        } else {
          // Clear any stale super_admin placeholders from previous local DB sessions
          const filtered = users.filter((u) => u.role !== 'super_admin');
          if (filtered.length !== users.length) {
            storage.set(STORAGE_KEYS.USERS, filtered);
          }
        }
      }

      // 2. Fetch Organizations
      const orgsRes = await api.get('/organizations').catch(() => null);
      if (orgsRes?.data) {
        const normalized = this.normalizeList(orgsRes.data);
        storage.set(STORAGE_KEYS.ORGANIZATIONS, normalized);
      }

      // 3. Fetch Branches
      const branchesRes = await api.get('/branches').catch(() => null);
      if (branchesRes?.data) {
        const normalized = this.normalizeList(branchesRes.data);
        storage.set(STORAGE_KEYS.BRANCHES, normalized);
      }

      // 4. Fetch Services & Categories
      const servicesRes = await api.get('/services').catch(() => null);
      if (servicesRes?.data) {
        const normalized = this.normalizeList(servicesRes.data);
        storage.set(STORAGE_KEYS.SERVICES, normalized);
      }

      const categoriesRes = await api.get('/services/categories').catch(() => null);
      if (categoriesRes?.data) {
        const normalized = this.normalizeList(categoriesRes.data);
        storage.set(STORAGE_KEYS.CATEGORIES, normalized);
      }

      // 5. Fetch Counters
      const countersRes = await api.get('/counters').catch(() => null);
      if (countersRes?.data) {
        const normalized = this.normalizeList(countersRes.data);
        storage.set(STORAGE_KEYS.COUNTERS, normalized);
      }

      // 6. Fetch Tokens
      const tokensRes = await api.get('/tokens').catch(() => null);
      if (tokensRes?.data) {
        const normalized = this.normalizeList(tokensRes.data);
        storage.set(STORAGE_KEYS.TOKENS, normalized);
      }

      // 7. Fetch Authenticated Collections (Activity Logs, Staff, Tickets) if session active
      const token = localStorage.getItem('smartq_token');
      if (token) {
        const [activityRes, staffRes, ticketsRes] = await Promise.all([
          api.get('/activity?limit=25').catch(() => null),
          api.get('/staff').catch(() => null),
          api.get('/support').catch(() => null),
        ]);

        if (activityRes?.data) {
          storage.set(STORAGE_KEYS.ACTIVITY_LOGS, this.normalizeList(activityRes.data));
        }

        if (ticketsRes?.data) {
          storage.set(STORAGE_KEYS.SUPPORT_TICKETS, this.normalizeList(ticketsRes.data));
        }

        if (staffRes?.data && Array.isArray(staffRes.data)) {
          const staffNormalized = this.normalizeList(staffRes.data);
          const existingNonStaff = storage
            .getAll(STORAGE_KEYS.USERS)
            .filter((u) => u.role !== 'staff');
          storage.set(STORAGE_KEYS.USERS, [...existingNonStaff, ...staffNormalized]);
        }
      }

      // 8. Setup Real-Time Socket Listeners
      this.setupSocketListeners();

      this.isInitialized = true;
      return { hasSuperAdmin };
    } catch (err) {
      console.warn('SyncService warning during init:', err.message);
      return { hasSuperAdmin };
    }
  }

  // Socket event listener setup
  setupSocketListeners() {
    const socket = getSocket();
    if (!socket) return;

    socket.on('token:booked', (token) => {
      const norm = this.normalizeDoc(token);
      const tokens = storage.getAll(STORAGE_KEYS.TOKENS);
      if (!tokens.some((t) => String(t.id) === String(norm.id))) {
        storage.insert(STORAGE_KEYS.TOKENS, norm);
      }
    });

    socket.on('token:called', (payload) => {
      const token = payload.token ? this.normalizeDoc(payload.token) : this.normalizeDoc(payload);
      storage.update(STORAGE_KEYS.TOKENS, token.id, token);
    });

    socket.on('token:serving', (token) => {
      const norm = this.normalizeDoc(token);
      storage.update(STORAGE_KEYS.TOKENS, norm.id, norm);
    });

    socket.on('token:completed', (token) => {
      const norm = this.normalizeDoc(token);
      storage.update(STORAGE_KEYS.TOKENS, norm.id, norm);
    });

    socket.on('token:cancelled', (token) => {
      const norm = this.normalizeDoc(token);
      storage.update(STORAGE_KEYS.TOKENS, norm.id, norm);
    });

    socket.on('token:no_show', (token) => {
      const norm = this.normalizeDoc(token);
      storage.update(STORAGE_KEYS.TOKENS, norm.id, norm);
    });

    socket.on('counter:updated', (counter) => {
      const norm = this.normalizeDoc(counter);
      storage.update(STORAGE_KEYS.COUNTERS, norm.id, norm);
    });

    socket.on('organization:updated', (org) => {
      const norm = this.normalizeDoc(org);
      storage.update(STORAGE_KEYS.ORGANIZATIONS, norm.id, norm);
    });

    socket.on('notification:new', (notif) => {
      const norm = this.normalizeDoc(notif);
      storage.insert(STORAGE_KEYS.NOTIFICATIONS, norm);
    });
  }

  // Safe migration of existing LocalStorage data to MongoDB
  async migrateLocalStorageToMongoDB() {
    try {
      const payload = {
        users: storage.getAll(STORAGE_KEYS.USERS),
        organizations: storage.getAll(STORAGE_KEYS.ORGANIZATIONS),
        branches: storage.getAll(STORAGE_KEYS.BRANCHES),
        services: storage.getAll(STORAGE_KEYS.SERVICES),
        counters: storage.getAll(STORAGE_KEYS.COUNTERS),
        tokens: storage.getAll(STORAGE_KEYS.TOKENS),
        supportTickets: storage.getAll(STORAGE_KEYS.SUPPORT_TICKETS),
      };

      // Only perform import if there is local data
      const hasData = Object.values(payload).some((arr) => arr.length > 0);
      if (!hasData) return null;

      const res = await api.post('/migration/import', payload);
      // Re-sync after migration
      await this.initSync();
      return res.data;
    } catch (err) {
      console.warn('Migration warning:', err.message);
      return null;
    }
  }
}

export const syncService = new SyncService();
export default syncService;
