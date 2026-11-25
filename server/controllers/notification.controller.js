import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';
import { ROLES } from '../config/constants.js';

/**
 * GET /api/notifications
 * Retrieves notifications for the authenticated user, adhering to strict role and organization isolation.
 */
export const getUserNotifications = async (req, res, next) => {
  try {
    const { category, type, unreadOnly, page = 1, limit = 50 } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    // Role-based visibility isolation
    const filter = {};

    if (req.user.role === ROLES.SUPER_ADMIN) {
      // Super Admin sees their own or system/super_admin category alerts
      filter.$or = [
        { userId: req.user._id },
        { category: { $in: ['super_admin', 'system'] } },
      ];
    } else if (req.user.role === ROLES.ORG_ADMIN && req.user.organizationId) {
      // Org Admin sees their own notifications OR their organization's notifications
      filter.$or = [
        { userId: req.user._id },
        { organizationId: req.user.organizationId, category: 'organization' },
      ];
    } else {
      // Customer and staff only see their own notifications
      filter.userId = req.user._id;
    }

    if (category) filter.category = category;
    if (type) filter.type = type;
    if (unreadOnly === 'true' || unreadOnly === true) filter.isRead = false;

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .populate('relatedQueueId', 'tokenNumber bookingDate status')
        .populate('organizationId', 'name'),
      Notification.countDocuments(filter),
      Notification.countDocuments({ ...filter, isRead: false }),
    ]);

    return successResponse(res, 200, 'Notifications retrieved successfully', {
      notifications,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum) || 1,
      unreadCount,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/notifications/unread-count
 * Returns lightweight unread notification count for dashboard bell icons.
 */
export const getUnreadCount = async (req, res, next) => {
  try {
    const filter = { isRead: false };

    if (req.user.role === ROLES.SUPER_ADMIN) {
      filter.$or = [
        { userId: req.user._id },
        { category: { $in: ['super_admin', 'system'] } },
      ];
    } else if (req.user.role === ROLES.ORG_ADMIN && req.user.organizationId) {
      filter.$or = [
        { userId: req.user._id },
        { organizationId: req.user.organizationId, category: 'organization' },
      ];
    } else {
      filter.userId = req.user._id;
    }

    const unreadCount = await Notification.countDocuments(filter);

    return successResponse(res, 200, 'Unread count retrieved', { unreadCount });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/notifications/:id/read
 * Marks a single notification as read.
 */
export const markAsRead = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Verify user owns or has organization rights to this notification
    const query = { _id: id };
    if (req.user.role === ROLES.SUPER_ADMIN) {
      // Super admin can mark system/super_admin or their own
      query.$or = [
        { userId: req.user._id },
        { category: { $in: ['super_admin', 'system'] } },
      ];
    } else if (req.user.role === ROLES.ORG_ADMIN && req.user.organizationId) {
      query.$or = [
        { userId: req.user._id },
        { organizationId: req.user.organizationId, category: 'organization' },
      ];
    } else {
      query.userId = req.user._id;
    }

    const notif = await Notification.findOneAndUpdate(
      query,
      { isRead: true, readAt: new Date() },
      { new: true }
    );

    if (!notif) {
      return errorResponse(res, 404, 'Notification not found or access denied.');
    }

    return successResponse(res, 200, 'Marked as read', notif);
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/notifications/read-all
 * Marks all notifications accessible to the user as read.
 */
export const markAllAsRead = async (req, res, next) => {
  try {
    const filter = { isRead: false };

    if (req.user.role === ROLES.SUPER_ADMIN) {
      filter.$or = [
        { userId: req.user._id },
        { category: { $in: ['super_admin', 'system'] } },
      ];
    } else if (req.user.role === ROLES.ORG_ADMIN && req.user.organizationId) {
      filter.$or = [
        { userId: req.user._id },
        { organizationId: req.user.organizationId, category: 'organization' },
      ];
    } else {
      filter.userId = req.user._id;
    }

    const result = await Notification.updateMany(filter, {
      $set: { isRead: true, readAt: new Date() },
    });

    return successResponse(res, 200, 'All notifications marked as read.', {
      modifiedCount: result.modifiedCount,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/notifications/:id
 * Removes a notification record.
 */
export const deleteNotification = async (req, res, next) => {
  try {
    const { id } = req.params;

    const query = { _id: id };
    if (req.user.role === ROLES.SUPER_ADMIN) {
      query.$or = [
        { userId: req.user._id },
        { category: { $in: ['super_admin', 'system'] } },
      ];
    } else if (req.user.role === ROLES.ORG_ADMIN && req.user.organizationId) {
      query.$or = [
        { userId: req.user._id },
        { organizationId: req.user.organizationId, category: 'organization' },
      ];
    } else {
      query.userId = req.user._id;
    }

    const deleted = await Notification.findOneAndDelete(query);
    if (!deleted) {
      return errorResponse(res, 404, 'Notification not found or access denied.');
    }

    return successResponse(res, 200, 'Notification deleted successfully.');
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/notifications/preferences
 * Returns the authenticated user's notification preferences.
 */
export const getPreferences = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('notificationPreferences role email');
    if (!user) {
      return errorResponse(res, 404, 'User not found.');
    }

    const defaultPrefs = {
      // Customer
      emailBookingConfirmation: true,
      emailQueueUpdates: true,
      emailTurnApproaching: true,
      emailBookingCancelled: true,
      // Org Admin
      emailNewBooking: true,
      emailCancellationAlert: true,
      emailDailySummary: true,
      emailUsageLimitAlert: true,
      // Super Admin
      emailOrgRegistration: true,
      emailOrgApproval: true,
      emailSystemAlert: true,
    };

    const preferences = {
      ...defaultPrefs,
      ...(user.notificationPreferences?.toObject ? user.notificationPreferences.toObject() : user.notificationPreferences),
    };

    return successResponse(res, 200, 'Notification preferences retrieved', {
      preferences,
      role: user.role,
      email: user.email,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/notifications/preferences
 * Updates the authenticated user's notification preferences.
 */
export const updatePreferences = async (req, res, next) => {
  try {
    const allowedKeys = [
      'emailBookingConfirmation',
      'emailQueueUpdates',
      'emailTurnApproaching',
      'emailBookingCancelled',
      'emailNewBooking',
      'emailCancellationAlert',
      'emailDailySummary',
      'emailUsageLimitAlert',
      'emailOrgRegistration',
      'emailOrgApproval',
      'emailSystemAlert',
    ];

    const updates = {};
    for (const key of allowedKeys) {
      if (req.body[key] !== undefined) {
        updates[`notificationPreferences.${key}`] = Boolean(req.body[key]);
      }
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    ).select('notificationPreferences role email');

    return successResponse(res, 200, 'Notification preferences updated successfully', {
      preferences: user.notificationPreferences,
    });
  } catch (error) {
    next(error);
  }
};

export default {
  getUserNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  getPreferences,
  updatePreferences,
};
