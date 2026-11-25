import storage, { STORAGE_KEYS } from './storage';
import { generateId } from '../utils/crypto';
import api from './api';

class CounterService {
  getAll() {
    return storage.getAll(STORAGE_KEYS.COUNTERS);
  }

  getByBranch(branchId) {
    return storage.query(
      STORAGE_KEYS.COUNTERS,
      (c) => String(c.branchId) === String(branchId) || String(c.branchId?._id) === String(branchId)
    );
  }

  getByOrganization(organizationId) {
    return storage.query(
      STORAGE_KEYS.COUNTERS,
      (c) => String(c.organizationId) === String(organizationId) || String(c.organizationId?._id) === String(organizationId)
    );
  }

  getById(id) {
    return storage.getById(STORAGE_KEYS.COUNTERS, id);
  }

  async create(counterData) {
    try {
      const res = await api.post('/counters', counterData);
      if (res?.data) {
        const doc = res.data;
        const norm = { ...doc, id: doc._id || doc.id };
        storage.insert(STORAGE_KEYS.COUNTERS, norm);
        return norm;
      }
    } catch {
      // Fallback
    }

    const newCounter = {
      id: generateId('ctr'),
      status: 'open',
      currentTokenId: null,
      staffId: null,
      createdAt: new Date().toISOString(),
      ...counterData,
    };
    return storage.insert(STORAGE_KEYS.COUNTERS, newCounter);
  }

  async update(id, updates) {
    try {
      await api.put(`/counters/${id}`, updates);
    } catch {
      // Fallback
    }
    return storage.update(STORAGE_KEYS.COUNTERS, id, updates);
  }

  async assignStaff(counterId, staffId) {
    try {
      await api.patch(`/counters/${counterId}/assign`, { staffId });
    } catch {
      // Fallback
    }
    return storage.update(STORAGE_KEYS.COUNTERS, counterId, { staffId });
  }

  async delete(id) {
    try {
      await api.delete(`/counters/${id}`);
    } catch {
      // Fallback
    }
    return storage.delete(STORAGE_KEYS.COUNTERS, id);
  }
}

export const counterService = new CounterService();
export default counterService;
