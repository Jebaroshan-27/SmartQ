import storage, { STORAGE_KEYS } from './storage';

/**
 * Report Service: Computes REAL statistics dynamically from actual stored records.
 * NEVER returns fabricated, hardcoded, or dummy data.
 */
class ReportService {
  // Super Admin Platform Analytics
  getPlatformAnalytics() {
    const orgs = storage.getAll(STORAGE_KEYS.ORGANIZATIONS);
    const branches = storage.getAll(STORAGE_KEYS.BRANCHES);
    const users = storage.getAll(STORAGE_KEYS.USERS);
    const tokens = storage.getAll(STORAGE_KEYS.TOKENS);
    const services = storage.getAll(STORAGE_KEYS.SERVICES);

    const approvedOrgs = orgs.filter((o) => o.status === 'approved').length;
    const pendingOrgs = orgs.filter((o) => o.status === 'pending').length;
    const rejectedOrgs = orgs.filter((o) => o.status === 'rejected').length;

    const customersCount = users.filter((u) => u.role === 'customer').length;
    const staffCount = users.filter((u) => u.role === 'staff').length;
    const orgAdminsCount = users.filter((u) => u.role === 'org_admin').length;

    const today = new Date().toDateString();
    const todayTokens = tokens.filter(
      (t) => new Date(t.bookedAt).toDateString() === today
    );

    const completedTokens = tokens.filter((t) => t.status === 'completed');
    const waitingTokens = tokens.filter((t) => t.status === 'waiting');
    const servingTokens = tokens.filter((t) => t.status === 'serving');
    const cancelledTokens = tokens.filter((t) => t.status === 'cancelled');

    // Calculate real average wait time (minutes)
    let totalWaitMinutes = 0;
    let tokensWithWait = 0;
    completedTokens.forEach((t) => {
      if (t.calledAt && t.bookedAt) {
        const diffMs = new Date(t.calledAt) - new Date(t.bookedAt);
        const diffMins = Math.max(0, Math.round(diffMs / 60000));
        totalWaitMinutes += diffMins;
        tokensWithWait++;
      }
    });
    const avgWaitTime =
      tokensWithWait > 0 ? Math.round(totalWaitMinutes / tokensWithWait) : 0;

    return {
      totalOrganizations: orgs.length,
      approvedOrganizations: approvedOrgs,
      pendingOrganizations: pendingOrgs,
      rejectedOrganizations: rejectedOrgs,
      totalBranches: branches.length,
      totalUsers: users.length,
      customersCount,
      staffCount,
      orgAdminsCount,
      totalServices: services.length,
      totalTokens: tokens.length,
      todayTokens: todayTokens.length,
      completedTokens: completedTokens.length,
      waitingTokens: waitingTokens.length,
      servingTokens: servingTokens.length,
      cancelledTokens: cancelledTokens.length,
      avgWaitMinutes: avgWaitTime,
      completionRate:
        tokens.length > 0
          ? Math.round((completedTokens.length / tokens.length) * 100)
          : 0,
    };
  }

  // Organization Admin Analytics
  getOrganizationAnalytics(organizationId) {
    const branches = storage.query(
      STORAGE_KEYS.BRANCHES,
      (b) => String(b.organizationId) === String(organizationId)
    );
    const services = storage.query(
      STORAGE_KEYS.SERVICES,
      (s) => String(s.organizationId) === String(organizationId)
    );
    const tokens = storage.query(
      STORAGE_KEYS.TOKENS,
      (t) => String(t.organizationId) === String(organizationId)
    );
    const staffAssignments = storage.query(
      STORAGE_KEYS.STAFF_ASSIGNMENTS,
      (a) => String(a.organizationId) === String(organizationId)
    );

    const today = new Date().toDateString();
    const todayTokens = tokens.filter(
      (t) => new Date(t.bookedAt).toDateString() === today
    );
    const completedTokens = tokens.filter((t) => t.status === 'completed');
    const waitingTokens = tokens.filter((t) => t.status === 'waiting');
    const servingTokens = tokens.filter((t) => t.status === 'serving');
    const cancelledTokens = tokens.filter((t) => t.status === 'cancelled');

    // Unique customers
    const uniqueCustomerIds = new Set(tokens.map((t) => t.customerId));

    // Calculate real average service duration
    let totalServiceMinutes = 0;
    let completedCount = 0;
    completedTokens.forEach((t) => {
      if (t.completedAt && t.calledAt) {
        const diffMs = new Date(t.completedAt) - new Date(t.calledAt);
        const mins = Math.max(1, Math.round(diffMs / 60000));
        totalServiceMinutes += mins;
        completedCount++;
      }
    });
    const avgServiceTime =
      completedCount > 0 ? Math.round(totalServiceMinutes / completedCount) : 0;

    return {
      branchesCount: branches.length,
      servicesCount: services.length,
      staffCount: staffAssignments.length,
      totalCustomersServed: completedTokens.length,
      uniqueCustomersCount: uniqueCustomerIds.size,
      totalTokens: tokens.length,
      todayTokens: todayTokens.length,
      completedTokens: completedTokens.length,
      waitingTokens: waitingTokens.length,
      servingTokens: servingTokens.length,
      cancelledTokens: cancelledTokens.length,
      avgServiceMinutes: avgServiceTime,
      completionRate:
        tokens.length > 0
          ? Math.round((completedTokens.length / tokens.length) * 100)
          : 0,
    };
  }

  // Staff Queue Analytics
  getStaffAnalytics(staffId, branchId) {
    const tokens = storage.query(
      STORAGE_KEYS.TOKENS,
      (t) => String(t.branchId) === String(branchId)
    );
    const today = new Date().toDateString();
    const todayTokens = tokens.filter(
      (t) => new Date(t.bookedAt).toDateString() === today
    );

    const myServedTokens = tokens.filter(
      (t) => String(t.staffId) === String(staffId) && t.status === 'completed'
    );
    const waitingTokens = todayTokens.filter((t) => t.status === 'waiting');
    const servingTokens = todayTokens.filter((t) => t.status === 'serving');

    return {
      todayQueueTotal: todayTokens.length,
      waitingCount: waitingTokens.length,
      servingCount: servingTokens.length,
      myServedCount: myServedTokens.length,
    };
  }
}

export const reportService = new ReportService();
export default reportService;
