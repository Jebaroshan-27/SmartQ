import storage, { STORAGE_KEYS } from './storage';
import { generateId } from '../utils/crypto';
import api from './api';

class CategoryService {
  getAll() {
    return storage.getAll(STORAGE_KEYS.CATEGORIES);
  }

  getById(id) {
    return storage.getById(STORAGE_KEYS.CATEGORIES, id);
  }

  async create(categoryData) {
    try {
      const res = await api.post('/services/categories', categoryData);
      if (res?.data) {
        const doc = res.data;
        const norm = { ...doc, id: doc._id || doc.id };
        storage.insert(STORAGE_KEYS.CATEGORIES, norm);
        return norm;
      }
    } catch {
      // Fallback
    }

    const newCat = {
      id: generateId('cat'),
      status: 'active',
      createdAt: new Date().toISOString(),
      ...categoryData,
    };
    return storage.insert(STORAGE_KEYS.CATEGORIES, newCat);
  }

  async update(id, updates) {
    return storage.update(STORAGE_KEYS.CATEGORIES, id, updates);
  }

  async delete(id) {
    return storage.delete(STORAGE_KEYS.CATEGORIES, id);
  }
}

export const categoryService = new CategoryService();
export default categoryService;
