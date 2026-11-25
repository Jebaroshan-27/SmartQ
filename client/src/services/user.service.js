import storage, { STORAGE_KEYS } from './storage';
import { generateId, hashPassword } from '../utils/crypto';
import activityService from './activity.service';
import api from './api';

class UserService {
  getAll() {
    const users = storage.getAll(STORAGE_KEYS.USERS);
    return users.map((u) => {
      const copy = { ...u };
      delete copy.passwordHash;
      return copy;
    });
  }

  getById(id) {
    const user = storage.getById(STORAGE_KEYS.USERS, id);
    if (!user) return null;
    const copy = { ...user };
    delete copy.passwordHash;
    return copy;
  }

  getByRole(role) {
    return this.getAll().filter((u) => u.role === role);
  }

  getStaffByOrganization(organizationId) {
    const users = this.getAll();
    return users.filter(
      (u) =>
        u.role === 'staff' &&
        (String(u.organizationId) === String(organizationId) ||
          String(u.organizationId?._id) === String(organizationId))
    );
  }

  async createStaff({
    name,
    email,
    phone,
    password,
    organizationId,
    branchId,
    counterId,
    adminUser,
  }) {
    try {
      const res = await api.post('/staff', {
        name,
        email,
        phone,
        password,
        organizationId,
        branchId,
        counterId,
      });

      if (res?.data) {
        const u = res.data;
        const norm = { ...u, id: u._id || u.id };
        storage.insert(STORAGE_KEYS.USERS, norm);
        return norm;
      }
    } catch {
      // Fallback
    }

    const cleanEmail = email.trim().toLowerCase();
    const users = storage.getAll(STORAGE_KEYS.USERS);
    if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      throw new Error('A user with this email already exists.');
    }

    const passwordHash = await hashPassword(password);
    const newStaff = {
      id: generateId('usr'),
      name: name.trim(),
      email: cleanEmail,
      phone: phone.trim(),
      role: 'staff',
      organizationId,
      branchId: branchId || null,
      counterId: counterId || null,
      passwordHash,
      status: 'active',
      avatar: '',
      createdAt: new Date().toISOString(),
    };

    storage.insert(STORAGE_KEYS.USERS, newStaff);

    if (counterId) {
      storage.update(STORAGE_KEYS.COUNTERS, counterId, {
        staffId: newStaff.id,
      });
    }

    activityService.log(
      adminUser,
      'CREATE_STAFF',
      `Created staff member ${name} (${cleanEmail}).`
    );

    const safeStaff = { ...newStaff };
    delete safeStaff.passwordHash;
    return safeStaff;
  }

  assignStaff(staffId, { branchId, counterId, adminUser }) {
    storage.update(STORAGE_KEYS.USERS, staffId, {
      branchId: branchId || null,
      counterId: counterId || null,
    });

    if (counterId) {
      storage.update(STORAGE_KEYS.COUNTERS, counterId, {
        staffId,
      });
    }

    activityService.log(
      adminUser,
      'ASSIGN_STAFF',
      `Updated assignment for staff member.`
    );
  }

  update(id, updates) {
    const updated = storage.update(STORAGE_KEYS.USERS, id, updates);
    if (!updated) return null;
    const safe = { ...updated };
    delete safe.passwordHash;
    return safe;
  }

  updateStatus(userId, status, actorUser) {
    const updated = storage.update(STORAGE_KEYS.USERS, userId, { status });
    activityService.log(
      actorUser,
      'UPDATE_USER_STATUS',
      `Changed user ${userId} status to ${status}.`
    );
    return updated;
  }
}

export const userService = new UserService();
export default userService;
