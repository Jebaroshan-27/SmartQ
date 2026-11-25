import storage, { STORAGE_KEYS } from './storage';
import { generateId } from '../utils/crypto';
import notificationService from './notification.service';
import activityService from './activity.service';
import api from './api';

class OrganizationService {
  getAll() {
    return storage.getAll(STORAGE_KEYS.ORGANIZATIONS);
  }

  getApproved() {
    return storage.query(
      STORAGE_KEYS.ORGANIZATIONS,
      (org) => org.status === 'approved'
    );
  }

  async fetchApproved(params = {}) {
    try {
      const query = { status: 'approved' };
      if (params.category && params.category !== 'All') query.category = params.category;
      if (params.search && params.search.trim()) query.search = params.search.trim();

      const res = await api.get('/organizations', { params: query });
      const orgs = res.data?.data || res.data;
      if (Array.isArray(orgs)) {
        const normalized = orgs.map((o) => ({ ...o, id: o._id || o.id }));
        storage.set(STORAGE_KEYS.ORGANIZATIONS, normalized);
        return normalized;
      }
    } catch {
      // Fallback
    }
    return this.getApproved();
  }

  async getNearby({ lat, lng, radius = 10000, category = '', search = '' }) {
    try {
      const params = { lat, lng, radius };
      if (category && category !== 'All') params.category = category;
      if (search && search.trim()) params.search = search.trim();

      const res = await api.get('/organizations/nearby', { params });
      const data = res.data?.data || res.data;
      const orgs = data?.organizations || [];
      return {
        organizations: orgs.map((o) => ({ ...o, id: o._id || o.id })),
        radiusKm: data?.radiusKm || radius / 1000,
        count: data?.total || orgs.length,
      };
    } catch (err) {
      throw err;
    }
  }

  getById(id) {
    return storage.getById(STORAGE_KEYS.ORGANIZATIONS, id);
  }

  getByAdminId(adminId) {
    const orgs = this.getAll();
    return orgs.find((org) => org.adminId === adminId || org.adminId?._id === adminId) || null;
  }

  async create(orgData) {
    try {
      const res = await api.post('/organizations', orgData);
      if (res?.data) {
        const doc = res.data;
        const norm = { ...doc, id: doc._id || doc.id };
        storage.insert(STORAGE_KEYS.ORGANIZATIONS, norm);
        return norm;
      }
    } catch {
      // Fallback
    }

    const newOrg = {
      id: generateId('org'),
      status: 'pending',
      createdAt: new Date().toISOString(),
      ...orgData,
    };
    return storage.insert(STORAGE_KEYS.ORGANIZATIONS, newOrg);
  }

  async update(id, updates) {
    try {
      await api.put(`/organizations/${id}`, updates);
    } catch {
      // Fallback
    }
    return storage.update(STORAGE_KEYS.ORGANIZATIONS, id, updates);
  }

  async approve(id, superAdminUser) {
    try {
      await api.patch(`/organizations/${id}/approve`);
    } catch {
      // Fallback
    }

    const org = this.getById(id);
    if (!org) throw new Error('Organization not found.');

    const updated = storage.update(STORAGE_KEYS.ORGANIZATIONS, id, {
      status: 'approved',
      approvedAt: new Date().toISOString(),
      approvedBy: superAdminUser?.id,
    });

    if (org.adminId) {
      notificationService.createNotification({
        userId: org.adminId,
        title: 'Organization Approved!',
        message: `Congratulations! Your organization "${org.name}" has been approved. You can now configure branches, services, and staff.`,
        type: 'approval',
        link: '/org-admin/branches',
      });
    }

    activityService.log(
      superAdminUser,
      'APPROVE_ORG',
      `Approved organization "${org.name}".`
    );

    return updated;
  }

  async reject(id, reason, superAdminUser) {
    try {
      await api.patch(`/organizations/${id}/reject`, { reason });
    } catch {
      // Fallback
    }

    const org = this.getById(id);
    if (!org) throw new Error('Organization not found.');

    const updated = storage.update(STORAGE_KEYS.ORGANIZATIONS, id, {
      status: 'rejected',
      rejectionReason: reason || 'Requirements not met.',
      rejectedAt: new Date().toISOString(),
      rejectedBy: superAdminUser?.id,
    });

    if (org.adminId) {
      notificationService.createNotification({
        userId: org.adminId,
        title: 'Organization Registration Rejected',
        message: `Your organization registration for "${org.name}" was rejected. Reason: ${reason || 'Requirements not met.'}`,
        type: 'system',
        link: '/org-admin/dashboard',
      });
    }

    activityService.log(
      superAdminUser,
      'REJECT_ORG',
      `Rejected organization "${org.name}". Reason: ${reason || 'N/A'}`
    );

    return updated;
  }

  async suspend(id, superAdminUser) {
    try {
      await api.patch(`/organizations/${id}/suspend`);
    } catch {
      // Fallback
    }

    const org = this.getById(id);
    if (!org) throw new Error('Organization not found.');

    const updated = storage.update(STORAGE_KEYS.ORGANIZATIONS, id, {
      status: 'suspended',
      suspendedAt: new Date().toISOString(),
    });

    if (org.adminId) {
      notificationService.createNotification({
        userId: org.adminId,
        title: 'Organization Suspended',
        message: `Your organization "${org.name}" has been suspended by platform administration.`,
        type: 'system',
        link: '/org-admin/dashboard',
      });
    }

    activityService.log(
      superAdminUser,
      'SUSPEND_ORG',
      `Suspended organization "${org.name}".`
    );

    return updated;
  }

  async activate(id, superAdminUser) {
    try {
      await api.patch(`/organizations/${id}/approve`);
    } catch {
      // Fallback
    }

    const org = this.getById(id);
    if (!org) throw new Error('Organization not found.');

    const updated = storage.update(STORAGE_KEYS.ORGANIZATIONS, id, {
      status: 'approved',
    });

    if (org.adminId) {
      notificationService.createNotification({
        userId: org.adminId,
        title: 'Organization Re-activated',
        message: `Your organization "${org.name}" has been reactivated.`,
        type: 'system',
        link: '/org-admin/dashboard',
      });
    }

    activityService.log(
      superAdminUser,
      'ACTIVATE_ORG',
      `Reactivated organization "${org.name}".`
    );

    return updated;
  }
}

export const organizationService = new OrganizationService();
export default organizationService;
