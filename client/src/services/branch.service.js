import storage, { STORAGE_KEYS } from './storage';
import { generateId } from '../utils/crypto';
import api from './api';

class BranchService {
  getAll() {
    return storage.getAll(STORAGE_KEYS.BRANCHES);
  }

  getByOrganization(organizationId) {
    return storage.query(
      STORAGE_KEYS.BRANCHES,
      (b) => String(b.organizationId) === String(organizationId) || String(b.organizationId?._id) === String(organizationId)
    );
  }

  getById(id) {
    return storage.getById(STORAGE_KEYS.BRANCHES, id);
  }

  async create(branchData) {
    try {
      const res = await api.post('/branches', branchData);
      if (res?.data) {
        const doc = res.data;
        const norm = { ...doc, id: doc._id || doc.id };
        storage.insert(STORAGE_KEYS.BRANCHES, norm);
        return norm;
      }
    } catch {
      // Fallback
    }

    const newBranch = {
      id: generateId('br'),
      status: 'active',
      createdAt: new Date().toISOString(),
      ...branchData,
    };
    return storage.insert(STORAGE_KEYS.BRANCHES, newBranch);
  }

  async update(id, updates) {
    try {
      await api.put(`/branches/${id}`, updates);
    } catch {
      // Fallback
    }
    return storage.update(STORAGE_KEYS.BRANCHES, id, updates);
  }

  async delete(id) {
    try {
      await api.delete(`/branches/${id}`);
    } catch {
      // Fallback
    }
    return storage.delete(STORAGE_KEYS.BRANCHES, id);
  }
}

export const branchService = new BranchService();
export default branchService;
