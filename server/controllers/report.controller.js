import Token from '../models/Token.js';
import Organization from '../models/Organization.js';
import User from '../models/User.js';
import Branch from '../models/Branch.js';
import Counter from '../models/Counter.js';
import Service from '../models/Service.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';
import { TOKEN_STATUS, ORG_STATUS, ROLES } from '../config/constants.js';

export const getSuperAdminAnalytics = async (req, res, next) => {
  try {
    const today = new Date().toISOString().split('T')[0];

    const [
      totalOrgs,
      pendingOrgs,
      approvedOrgs,
      totalUsers,
      customerCount,
      staffCount,
      totalBranches,
      totalCounters,
      todayTokensCount,
      todayCompletedCount,
      todayWaitingCount,
    ] = await Promise.all([
      Organization.countDocuments(),
      Organization.countDocuments({ status: ORG_STATUS.PENDING }),
      Organization.countDocuments({ status: ORG_STATUS.APPROVED }),
      User.countDocuments(),
      User.countDocuments({ role: ROLES.CUSTOMER }),
      User.countDocuments({ role: ROLES.STAFF }),
      Branch.countDocuments(),
      Counter.countDocuments(),
      Token.countDocuments({ bookingDate: today }),
      Token.countDocuments({ bookingDate: today, status: TOKEN_STATUS.COMPLETED }),
      Token.countDocuments({ bookingDate: today, status: TOKEN_STATUS.WAITING }),
    ]);

    // Calculate real average duration from completed tokens
    const durationAggregation = await Token.aggregate([
      { $match: { status: TOKEN_STATUS.COMPLETED, actualDurationMinutes: { $gt: 0 } } },
      { $group: { _id: null, avgDuration: { $avg: '$actualDurationMinutes' } } },
    ]);
    const avgServiceTime = durationAggregation[0]
      ? Math.round(durationAggregation[0].avgDuration)
      : 12;

    // Last 7 days token volume aggregation
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const dateStr = sevenDaysAgo.toISOString().split('T')[0];

    const dailyTokens = await Token.aggregate([
      { $match: { bookingDate: { $gte: dateStr } } },
      { $group: { _id: '$bookingDate', count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);

    return successResponse(res, 200, 'Super admin analytics calculated', {
      totalOrganizations: totalOrgs,
      pendingApprovals: pendingOrgs,
      approvedOrganizations: approvedOrgs,
      totalUsers,
      totalCustomers: customerCount,
      totalStaff: staffCount,
      totalBranches,
      totalCounters,
      todayTokens: todayTokensCount,
      todayCompleted: todayCompletedCount,
      todayWaiting: todayWaitingCount,
      avgServiceTimeMinutes: avgServiceTime,
      dailyTrend: dailyTokens,
    });
  } catch (error) {
    next(error);
  }
};

export const getOrgAdminAnalytics = async (req, res, next) => {
  try {
    let orgId = req.query.organizationId;
    if (req.user.role === ROLES.ORG_ADMIN) {
      orgId = req.user.organizationId;
    }

    if (!orgId) {
      return errorResponse(res, 400, 'Organization ID is required.');
    }

    const today = new Date().toISOString().split('T')[0];

    const [
      branchesCount,
      servicesCount,
      countersCount,
      staffCount,
      todayTokens,
      completedToday,
      waitingToday,
      servingToday,
    ] = await Promise.all([
      Branch.countDocuments({ organizationId: orgId }),
      Service.countDocuments({ organizationId: orgId }),
      Counter.countDocuments({ organizationId: orgId }),
      User.countDocuments({ organizationId: orgId, role: ROLES.STAFF }),
      Token.countDocuments({ organizationId: orgId, bookingDate: today }),
      Token.countDocuments({ organizationId: orgId, bookingDate: today, status: TOKEN_STATUS.COMPLETED }),
      Token.countDocuments({ organizationId: orgId, bookingDate: today, status: TOKEN_STATUS.WAITING }),
      Token.countDocuments({ organizationId: orgId, bookingDate: today, status: TOKEN_STATUS.SERVING }),
    ]);

    const serviceBreakdown = await Token.aggregate([
      { $match: { organizationId: orgId, bookingDate: today } },
      { $group: { _id: '$serviceId', count: { $sum: 1 } } },
      {
        $lookup: {
          from: 'services',
          localField: '_id',
          foreignField: '_id',
          as: 'service',
        },
      },
      { $unwind: { path: '$service', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          serviceName: '$service.name',
          count: 1,
        },
      },
    ]);

    return successResponse(res, 200, 'Org analytics calculated', {
      branchesCount,
      servicesCount,
      countersCount,
      staffCount,
      todayTokens,
      completedToday,
      waitingToday,
      servingToday,
      serviceBreakdown,
    });
  } catch (error) {
    next(error);
  }
};
