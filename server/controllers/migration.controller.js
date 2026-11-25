import User from '../models/User.js';
import Organization from '../models/Organization.js';
import Branch from '../models/Branch.js';
import Service from '../models/Service.js';
import Counter from '../models/Counter.js';
import Token from '../models/Token.js';
import SupportTicket from '../models/SupportTicket.js';
import ActivityLog from '../models/ActivityLog.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';
import bcrypt from 'bcryptjs';

export const importLocalStorageData = async (req, res, next) => {
  try {
    const {
      users = [],
      organizations = [],
      branches = [],
      services = [],
      counters = [],
      tokens = [],
      supportTickets = [],
    } = req.body;

    const migrationReport = {
      usersImported: 0,
      organizationsImported: 0,
      branchesImported: 0,
      servicesImported: 0,
      countersImported: 0,
      tokensImported: 0,
      ticketsImported: 0,
      skipped: [],
    };

    // ID mapping for legacy string IDs (e.g. "usr_123" -> Mongo ObjectId)
    const idMap = new Map();

    // 1. Migrate Organizations first
    for (const org of organizations) {
      if (!org.name) continue;
      let existing = await Organization.findOne({ name: org.name });
      if (!existing) {
        const strAddress =
          typeof org.address === 'string' ? org.address : org.address?.street || '';
        const strCity = org.city || (typeof org.address === 'object' ? org.address?.city || '' : '') || '';
        existing = new Organization({
          name: org.name,
          category: org.category || 'General',
          email: org.email || `${org.name.toLowerCase().replace(/\s+/g, '')}@example.com`,
          phone: org.phone || '',
          status: org.status || 'approved',
          address: strAddress,
          city: strCity,
          adminId: req.user._id,
        });
        await existing.save();
        migrationReport.organizationsImported++;
      }
      if (org.id) idMap.set(String(org.id), existing._id);
    }

    // 2. Migrate Users (strictly disallow importing super_admin accounts)
    for (const u of users) {
      if (!u.email || u.role === 'super_admin') continue;
      let existing = await User.findOne({ email: u.email.toLowerCase() });
      if (!existing && u.passwordHash) {
        const userOrgId = u.organizationId ? idMap.get(String(u.organizationId)) : null;

        existing = new User({
          name: u.name || 'SmartQ User',
          email: u.email.toLowerCase(),
          phone: u.phone || '',
          password: u.passwordHash,
          role: u.role === 'org_admin' || u.role === 'staff' ? u.role : 'customer',
          status: u.status || 'active',
          organizationId: userOrgId,
        });
        await existing.save({ validateBeforeSave: false });
        migrationReport.usersImported++;
      }
      if (u.id && existing) idMap.set(String(u.id), existing._id);
    }

    // 3. Migrate Branches
    for (const b of branches) {
      if (!b.name) continue;
      const orgId = b.organizationId ? idMap.get(String(b.organizationId)) : null;
      let existing = await Branch.findOne({ name: b.name });
      if (!existing && orgId) {
        const strAddress = typeof b.address === 'string' ? b.address : b.address?.street || '';
        const strCity = b.city || (typeof b.address === 'object' ? b.address?.city || '' : '') || '';
        existing = new Branch({
          organizationId: orgId,
          name: b.name,
          code: b.code || b.name.substring(0, 3).toUpperCase(),
          phone: b.phone || '',
          email: b.email || '',
          address: strAddress,
          city: strCity,
          operatingHours: typeof b.operatingHours === 'string' ? b.operatingHours : '9:00 AM - 5:00 PM',
          status: b.status === 'inactive' ? 'inactive' : 'active',
        });
        await existing.save();
        migrationReport.branchesImported++;
      }
      if (b.id && existing) idMap.set(String(b.id), existing._id);
    }

    // 4. Migrate Services
    for (const s of services) {
      if (!s.name) continue;
      const orgId = s.organizationId ? idMap.get(String(s.organizationId)) : null;
      let existing = await Service.findOne({ name: s.name });
      if (!existing && orgId) {
        const branchIds = (s.branches || [])
          .map((bid) => idMap.get(String(bid)))
          .filter(Boolean);

        existing = new Service({
          organizationId: orgId,
          name: s.name,
          description: s.description || '',
          tokenPrefix: s.tokenPrefix || 'A',
          estimatedDurationMinutes: s.estimatedDurationMinutes || 15,
          branches: branchIds,
          isActive: s.isActive !== false,
        });
        await existing.save();
        migrationReport.servicesImported++;
      }
      if (s.id && existing) idMap.set(String(s.id), existing._id);
    }

    // 5. Migrate Counters
    for (const c of counters) {
      const branchId = c.branchId ? idMap.get(String(c.branchId)) : null;
      const orgId = c.organizationId ? idMap.get(String(c.organizationId)) : null;
      if (!branchId || !orgId) continue;

      let existing = await Counter.findOne({
        branchId,
        counterNumber: c.counterNumber || 1,
      });

      if (!existing) {
        existing = new Counter({
          organizationId: orgId,
          branchId,
          name: c.name || `Counter ${c.counterNumber}`,
          counterNumber: c.counterNumber || 1,
          status: c.status || 'closed',
        });
        await existing.save();
        migrationReport.countersImported++;
      }
      if (c.id && existing) idMap.set(String(c.id), existing._id);
    }

    // 6. Migrate Tokens
    for (const t of tokens) {
      if (!t.tokenNumber) continue;
      const orgId = t.organizationId ? idMap.get(String(t.organizationId)) : null;
      const branchId = t.branchId ? idMap.get(String(t.branchId)) : null;
      const serviceId = t.serviceId ? idMap.get(String(t.serviceId)) : null;
      const custId = t.customerId ? idMap.get(String(t.customerId)) : null;

      if (!orgId || !branchId || !serviceId) continue;

      const existing = await Token.findOne({
        tokenNumber: t.tokenNumber,
        branchId,
        bookingDate: t.bookingDate || (t.bookedAt ? t.bookedAt.split('T')[0] : '2026-11-21'),
      });

      if (!existing) {
        await Token.create({
          tokenNumber: t.tokenNumber,
          dailySequenceNumber: t.dailySequenceNumber || 1,
          organizationId: orgId,
          branchId,
          serviceId,
          customerId: custId,
          customerName: t.customerName || 'Customer',
          customerPhone: t.customerPhone || '',
          customerEmail: t.customerEmail || '',
          status: t.status || 'waiting',
          queuePosition: t.queuePosition || 1,
          estimatedWaitMinutes: t.estimatedWaitMinutes || 15,
          bookingDate: t.bookingDate || (t.bookedAt ? t.bookedAt.split('T')[0] : '2026-11-21'),
          bookedAt: t.bookedAt ? new Date(t.bookedAt) : new Date(),
        });
        migrationReport.tokensImported++;
      }
    }

    await ActivityLog.create({
      action: 'DATA_MIGRATION',
      description: `Imported legacy LocalStorage data: ${migrationReport.usersImported} users, ${migrationReport.organizationsImported} orgs, ${migrationReport.tokensImported} tokens.`,
      details: migrationReport,
    });

    return successResponse(res, 200, 'Migration completed successfully.', migrationReport);
  } catch (error) {
    next(error);
  }
};
