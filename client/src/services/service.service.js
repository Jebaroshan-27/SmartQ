import storage, { STORAGE_KEYS } from './storage';
import { generateId } from '../utils/crypto';
import api from './api';

class ServiceManagementService {
  getAll() {
    return storage.getAll(STORAGE_KEYS.SERVICES);
  }

  getByOrganization(organizationId) {
    return storage.query(
      STORAGE_KEYS.SERVICES,
      (s) => String(s.organizationId) === String(organizationId) || String(s.organizationId?._id) === String(organizationId)
    );
  }

  getByBranch(branchId) {
    return storage.query(STORAGE_KEYS.SERVICES, (s) => {
      const branches = s.branches || s.branchIds || [];
      if (branches.length === 0) return true;
      return branches.some((b) => String(b.id || b._id || b) === String(branchId));
    });
  }

  getById(id) {
    return storage.getById(STORAGE_KEYS.SERVICES, id);
  }

  async create(serviceData) {
    try {
      const res = await api.post('/services', serviceData);
      if (res?.data) {
        const doc = res.data;
        const norm = { ...doc, id: doc._id || doc.id };
        storage.insert(STORAGE_KEYS.SERVICES, norm);
        return norm;
      }
    } catch {
      // Fallback
    }

    const newService = {
      id: generateId('srv'),
      status: 'active',
      tokenPrefix: (serviceData.name || 'A').charAt(0).toUpperCase(),
      prefixLetter: (serviceData.name || 'A').charAt(0).toUpperCase(),
      estimatedDurationMinutes: Number(serviceData.estimatedDurationMinutes) || 15,
      createdAt: new Date().toISOString(),
      ...serviceData,
    };
    return storage.insert(STORAGE_KEYS.SERVICES, newService);
  }

  async update(id, updates) {
    try {
      await api.put(`/services/${id}`, updates);
    } catch {
      // Fallback
    }
    return storage.update(STORAGE_KEYS.SERVICES, id, updates);
  }

  async delete(id) {
    try {
      await api.delete(`/services/${id}`);
    } catch {
      // Fallback
    }
    return storage.delete(STORAGE_KEYS.SERVICES, id);
  }
}

export const serviceManagementService = new ServiceManagementService();
export default serviceManagementService;
