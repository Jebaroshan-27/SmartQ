import api from './api';
import storage, { STORAGE_KEYS } from './storage';
import { getSocket, refreshSocketAuth } from './socket';

const extractRefId = (value) => {
  if (!value) return null;
  if (typeof value === 'object') {
    return value._id ? String(value._id) : value.id ? String(value.id) : null;
  }
  return String(value);
};

class SyncService {
  constructor() {
    this.isInitialized = false;
    this.boundSocket = null;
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

  normalizeTokenDoc(doc, existing = null) {
    if (!doc || typeof doc !== 'object') return doc;
    const base = this.normalizeDoc(doc);

    const orgName =
      doc.organizationName ||
      (typeof doc.organizationId === 'object' ? doc.organizationId?.name : null) ||
      existing?.organizationName ||
      'Organization';
    const branchName =
      doc.branchName ||
      (typeof doc.branchId === 'object' ? doc.branchId?.name : null) ||
      existing?.branchName ||
      'Main Branch';
    const serviceName =
      doc.serviceName ||
      (typeof doc.serviceId === 'object' ? doc.serviceId?.name : null) ||
      existing?.serviceName ||
      'General Service';
    const counterName =
      doc.counterName ||
      (typeof doc.counterId === 'object'
        ? doc.counterId?.name ||
          (doc.counterId?.counterNumber ? `Counter ${doc.counterId.counterNumber}` : '')
        : null) ||
      existing?.counterName ||
      '';
    const staffName =
      doc.staffName ||
      (typeof doc.staffId === 'object' ? doc.staffId?.name : null) ||
      existing?.staffName ||
      '';

    return {
      ...base,
      organizationId: extractRefId(doc.organizationId) ?? existing?.organizationId ?? null,
      organizationName: orgName,
      branchId: extractRefId(doc.branchId) ?? existing?.branchId ?? null,
      branchName,
      serviceId: extractRefId(doc.serviceId) ?? existing?.serviceId ?? null,
      serviceName,
      counterId: extractRefId(doc.counterId) ?? existing?.counterId ?? null,
      counterName,
      staffId: extractRefId(doc.staffId) ?? existing?.staffId ?? null,
      staffName,
      customerId: extractRefId(doc.customerId) ?? existing?.customerId ?? null,
    };
  }

  upsertToken(rawToken) {
    if (!rawToken || typeof rawToken !== 'object') return;
    const id = rawToken._id?.toString() || rawToken.id;
    if (!id) return;

    const existing = storage.getById(STORAGE_KEYS.TOKENS, id);
    const norm = this.normalizeTokenDoc(rawToken, existing);
    if (existing) {
      storage.update(STORAGE_KEYS.TOKENS, id, norm);
    } else {
      storage.insert(STORAGE_KEYS.TOKENS, norm);
    }
  }

  // Initialize and synchronize all collections from MongoDB Atlas
  async initSync() {
    let hasSuperAdmin = null;
    try {
      // 1. Check Super Admin status from MongoDB Atlas
      const superAdminRes = await api.get('/auth/super-admin/check').catch(() => null);
      if (
        superAdminRes?.success === true &&
        typeof superAdminRes?.data?.hasSuperAdmin === 'boolean'
      ) {
        hasSuperAdmin = superAdminRes.data.hasSuperAdmin;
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
      if (Array.isArray(tokensRes?.data)) {
        const normalized = tokensRes.data.map((t) => this.normalizeTokenDoc(t));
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
    const socket = refreshSocketAuth() || getSocket();
    if (!socket) return;

    const events = [
      'token:booked',
      'token:new',
      'token:called',
      'token:recalled',
      'token:serving',
      'token:completed',
      'token:cancelled',
      'token:no_show',
      'token:updated',
      'queue:updated',
      'counter:updated',
      'counter:deleted',
      'organization:updated',
      'notification:new',
    ];
    events.forEach((evt) => socket.off(evt));
    this.boundSocket = socket;

    socket.on('token:booked', (token) => {
      this.upsertToken(token);
    });

    socket.on('token:new', (token) => {
      this.upsertToken(token);
    });

    socket.on('token:called', (payload) => {
      const rawToken = payload?.token || payload;
      this.upsertToken(rawToken);
      if (payload?.counter) {
        const normCounter = this.normalizeDoc(payload.counter);
        const existingCounter = storage.getById(STORAGE_KEYS.COUNTERS, normCounter.id);
        if (existingCounter) {
          storage.update(STORAGE_KEYS.COUNTERS, normCounter.id, normCounter);
        } else {
          storage.insert(STORAGE_KEYS.COUNTERS, normCounter);
        }
      }
    });

    socket.on('token:recalled', (token) => {
      this.upsertToken(token);
    });

    socket.on('token:serving', (token) => {
      this.upsertToken(token);
    });

    socket.on('token:completed', (token) => {
      this.upsertToken(token);
    });

    socket.on('token:cancelled', (token) => {
      this.upsertToken(token);
    });

    socket.on('token:no_show', (token) => {
      this.upsertToken(token);
    });

    socket.on('token:updated', (token) => {
      this.upsertToken(token);
    });

    socket.on('queue:updated', async (payload) => {
      if (!payload?.branchId) return;
      try {
        const res = await api.get('/tokens', {
          params: { branchId: extractRefId(payload.branchId) },
        });
        if (Array.isArray(res?.data)) {
          const branchIdStr = extractRefId(payload.branchId);
          const freshBranchTokens = res.data.map((t) => this.normalizeTokenDoc(t));
          const otherTokens = storage
            .getAll(STORAGE_KEYS.TOKENS)
            .filter((t) => extractRefId(t.branchId) !== branchIdStr);
          storage.set(STORAGE_KEYS.TOKENS, [...freshBranchTokens, ...otherTokens]);
        }
      } catch {
        // Non-fatal; individual token events already keep local cache updated
      }
    });

    socket.on('counter:updated', (counter) => {
      const norm = this.normalizeDoc(counter);
      const existing = storage.getById(STORAGE_KEYS.COUNTERS, norm.id);
      if (existing) {
        storage.update(STORAGE_KEYS.COUNTERS, norm.id, norm);
      } else {
        storage.insert(STORAGE_KEYS.COUNTERS, norm);
      }
    });

    socket.on('counter:deleted', (payload) => {
      if (payload?.counterId) {
        storage.delete(STORAGE_KEYS.COUNTERS, payload.counterId);
      }
    });

    socket.on('organization:updated', (org) => {
      const norm = this.normalizeDoc(org);
      storage.update(STORAGE_KEYS.ORGANIZATIONS, norm.id, norm);
    });

    socket.on('notification:new', (notif) => {
      const norm = this.normalizeDoc(notif);
      if (!norm?.id) return;
      const normalizedNotif = {
        ...norm,
        userId: extractRefId(norm.userId),
        organizationId: extractRefId(norm.organizationId),
      };
      const existing = storage.getAll(STORAGE_KEYS.NOTIFICATIONS);
      if (!existing.some((n) => String(n.id) === String(normalizedNotif.id))) {
        storage.insert(STORAGE_KEYS.NOTIFICATIONS, normalizedNotif);
      }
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
