import ActivityLog from '../models/ActivityLog.js';
import { successResponse } from '../utils/apiResponse.js';
import { ROLES } from '../config/constants.js';

export const getActivityLogs = async (req, res, next) => {
  try {
    const { limit = 20, organizationId, action } = req.query;
    const filter = {};

    if (req.user.role === ROLES.ORG_ADMIN) {
      filter.organizationId = req.user.organizationId;
    } else if (organizationId && req.user.role === ROLES.SUPER_ADMIN) {
      filter.organizationId = organizationId;
    }

    if (action) {
      filter.action = action;
    }

    const logs = await ActivityLog.find(filter)
      .populate('userId', 'name email role')
      .sort({ createdAt: -1 })
      .limit(Number(limit));

    return successResponse(res, 200, 'Activity logs retrieved', logs);
  } catch (error) {
    next(error);
  }
};
