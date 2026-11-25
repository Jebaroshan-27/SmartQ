import Organization from '../models/Organization.js';
import Notification from '../models/Notification.js';
import ActivityLog from '../models/ActivityLog.js';
import User from '../models/User.js';
import { notifyOrgApproval } from '../services/notificationService.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';
import { ORG_STATUS, ROLES } from '../config/constants.js';
import { emitToUser, broadcastEvent } from '../sockets/socketHandler.js';

export const getOrganizations = async (req, res, next) => {
  try {
    const { status, category, search } = req.query;
    const filter = {};

    // By default, non-superadmins only see approved orgs unless querying their own
    if (req.user?.role === ROLES.SUPER_ADMIN) {
      if (status) filter.status = status;
    } else {
      filter.status = status || ORG_STATUS.APPROVED;
    }

    if (category && category !== 'All') filter.category = category;
    if (search && search.trim()) {
      const q = search.trim();
      filter.$or = [
        { name: { $regex: q, $options: 'i' } },
        { city: { $regex: q, $options: 'i' } },
        { category: { $regex: q, $options: 'i' } },
      ];
    }

    const organizations = await Organization.find(filter)
      .populate('adminId', 'name email phone')
      .sort({ createdAt: -1 });

    return successResponse(res, 200, 'Organizations retrieved', organizations);
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/organizations/nearby?lat=LAT&lng=LNG&radius=10000
 * Retrieves approved organizations within radius (meters) sorted by nearest distance.
 */
export const getNearbyOrganizations = async (req, res, next) => {
  try {
    const { lat, lng, radius = 10000, category, search, page = 1, limit = 50 } = req.query;

    if (lat === undefined || lng === undefined || lat === null || lng === null || lat === '' || lng === '') {
      return errorResponse(res, 400, 'Customer latitude (lat) and longitude (lng) are required for nearby search.');
    }

    const latitude = parseFloat(lat);
    const longitude = parseFloat(lng);
    const radiusMeters = parseFloat(radius) || 10000;

    if (isNaN(latitude) || latitude < -90 || latitude > 90) {
      return errorResponse(res, 400, 'Invalid latitude. Must be a valid coordinate between -90 and 90.');
    }
    if (isNaN(longitude) || longitude < -180 || longitude > 180) {
      return errorResponse(res, 400, 'Invalid longitude. Must be a valid coordinate between -180 and 180.');
    }
    if (isNaN(radiusMeters) || radiusMeters <= 0) {
      return errorResponse(res, 400, 'Invalid search radius. Must be greater than 0.');
    }

    const matchConditions = {
      status: ORG_STATUS.APPROVED,
    };

    if (category && category !== 'All') {
      matchConditions.category = category;
    }

    if (search && search.trim()) {
      const q = search.trim();
      matchConditions.$or = [
        { name: { $regex: q, $options: 'i' } },
        { city: { $regex: q, $options: 'i' } },
        { category: { $regex: q, $options: 'i' } },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;

    // MongoDB Geospatial Spherical $geoNear Pipeline
    const pipeline = [
      {
        $geoNear: {
          near: {
            type: 'Point',
            coordinates: [longitude, latitude],
          },
          distanceField: 'distanceMeters',
          maxDistance: radiusMeters,
          spherical: true,
          query: matchConditions,
        },
      },
      {
        $addFields: {
          distanceKm: {
            $round: [{ $divide: ['$distanceMeters', 1000] }, 1],
          },
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: 'adminId',
          foreignField: '_id',
          as: 'adminUser',
        },
      },
      {
        $unwind: {
          path: '$adminUser',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          'adminUser.password': 0,
          'adminUser.refreshToken': 0,
        },
      },
      {
        $skip: skip,
      },
      {
        $limit: limitNum,
      },
    ];

    const results = await Organization.aggregate(pipeline);

    return successResponse(res, 200, 'Nearby organizations retrieved successfully', {
      organizations: results,
      total: results.length,
      radiusKm: radiusMeters / 1000,
      customerLocation: { latitude, longitude },
    });
  } catch (error) {
    next(error);
  }
};

export const getOrganizationById = async (req, res, next) => {
  try {
    const org = await Organization.findById(req.params.id).populate('adminId', 'name email phone');
    if (!org) {
      return errorResponse(res, 404, 'Organization not found.');
    }
    return successResponse(res, 200, 'Organization retrieved', org);
  } catch (error) {
    next(error);
  }
};

export const getMyOrganization = async (req, res, next) => {
  try {
    if (!req.user.organizationId) {
      return errorResponse(res, 404, 'No organization associated with this account.');
    }
    const org = await Organization.findById(req.user.organizationId);
    if (!org) {
      return errorResponse(res, 404, 'Organization not found.');
    }
    return successResponse(res, 200, 'My organization retrieved', org);
  } catch (error) {
    next(error);
  }
};

export const updateOrganization = async (req, res, next) => {
  try {
    const { id } = req.params;
    // Verify permission: super admin or org admin of this org
    if (
      req.user.role !== ROLES.SUPER_ADMIN &&
      req.user.organizationId?.toString() !== id.toString()
    ) {
      return errorResponse(res, 403, 'Permission denied.');
    }

    const updates = { ...req.body };
    delete updates.status; // status can only be updated by approve/reject/suspend
    delete updates.adminId;

    if (
      updates.latitude !== undefined &&
      updates.longitude !== undefined &&
      updates.latitude !== null &&
      updates.longitude !== null &&
      updates.latitude !== '' &&
      updates.longitude !== ''
    ) {
      const lat = parseFloat(updates.latitude);
      const lng = parseFloat(updates.longitude);
      if (!isNaN(lat) && !isNaN(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
        updates.latitude = lat;
        updates.longitude = lng;
        updates.location = {
          type: 'Point',
          coordinates: [lng, lat],
        };
      }
    }

    const org = await Organization.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    });

    if (!org) {
      return errorResponse(res, 404, 'Organization not found.');
    }

    return successResponse(res, 200, 'Organization updated successfully', org);
  } catch (error) {
    next(error);
  }
};

export const approveOrganization = async (req, res, next) => {
  try {
    const { id } = req.params;
    const org = await Organization.findById(id);
    if (!org) {
      return errorResponse(res, 404, 'Organization not found.');
    }

    org.status = ORG_STATUS.APPROVED;
    org.approvedAt = new Date();
    org.approvedBy = req.user._id;
    org.rejectionReason = undefined;
    await org.save();

    // Notify organization admin via Email & In-App
    if (org.adminId) {
      User.findById(org.adminId)
        .then((adminUser) => {
          if (adminUser) notifyOrgApproval(org, adminUser, 'approved');
        })
        .catch(() => {});
    }

    await ActivityLog.create({
      userId: req.user._id,
      userRole: ROLES.SUPER_ADMIN,
      organizationId: org._id,
      action: 'APPROVE_ORG',
      description: `Approved organization "${org.name}".`,
    });

    broadcastEvent('organization:updated', org);

    return successResponse(res, 200, `Organization "${org.name}" approved successfully.`, org);
  } catch (error) {
    next(error);
  }
};

export const rejectOrganization = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const org = await Organization.findById(id);
    if (!org) {
      return errorResponse(res, 404, 'Organization not found.');
    }

    org.status = ORG_STATUS.REJECTED;
    org.rejectionReason = reason || 'Requirements not met.';
    await org.save();

    if (org.adminId) {
      User.findById(org.adminId)
        .then((adminUser) => {
          if (adminUser) notifyOrgApproval(org, adminUser, 'rejected', org.rejectionReason);
        })
        .catch(() => {});
    }

    await ActivityLog.create({
      userId: req.user._id,
      userRole: ROLES.SUPER_ADMIN,
      organizationId: org._id,
      action: 'REJECT_ORG',
      description: `Rejected organization "${org.name}". Reason: ${org.rejectionReason}`,
    });

    broadcastEvent('organization:updated', org);

    return successResponse(res, 200, `Organization "${org.name}" rejected.`, org);
  } catch (error) {
    next(error);
  }
};

export const suspendOrganization = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const org = await Organization.findById(id);
    if (!org) {
      return errorResponse(res, 404, 'Organization not found.');
    }

    org.status = ORG_STATUS.SUSPENDED;
    org.rejectionReason = reason || 'Suspended by platform administration.';
    await org.save();

    if (org.adminId) {
      User.findById(org.adminId)
        .then((adminUser) => {
          if (adminUser) notifyOrgApproval(org, adminUser, 'suspended', org.rejectionReason);
        })
        .catch(() => {});
    }

    await ActivityLog.create({
      userId: req.user._id,
      userRole: ROLES.SUPER_ADMIN,
      organizationId: org._id,
      action: 'SUSPEND_ORG',
      description: `Suspended organization "${org.name}".`,
    });

    broadcastEvent('organization:updated', org);

    return successResponse(res, 200, `Organization "${org.name}" suspended.`, org);
  } catch (error) {
    next(error);
  }
};
