import PlatformSettings from '../models/PlatformSettings.js';
import OrganizationSettings from '../models/OrganizationSettings.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';

export const getPlatformSettings = async (req, res, next) => {
  try {
    let settings = await PlatformSettings.findOne();
    if (!settings) {
      settings = await PlatformSettings.create({});
    }
    return successResponse(res, 200, 'Platform settings', settings);
  } catch (error) {
    next(error);
  }
};

export const updatePlatformSettings = async (req, res, next) => {
  try {
    let settings = await PlatformSettings.findOne();
    if (!settings) {
      settings = new PlatformSettings(req.body);
    } else {
      Object.assign(settings, req.body);
    }
    await settings.save();
    return successResponse(res, 200, 'Platform settings updated', settings);
  } catch (error) {
    next(error);
  }
};

export const getOrgSettings = async (req, res, next) => {
  try {
    const orgId = req.params.organizationId || req.user.organizationId;
    if (!orgId) return errorResponse(res, 400, 'Organization ID is required.');

    let settings = await OrganizationSettings.findOne({ organizationId: orgId });
    if (!settings) {
      settings = await OrganizationSettings.create({ organizationId: orgId });
    }
    return successResponse(res, 200, 'Organization settings', settings);
  } catch (error) {
    next(error);
  }
};

export const updateOrgSettings = async (req, res, next) => {
  try {
    const orgId = req.params.organizationId || req.user.organizationId;
    if (!orgId) return errorResponse(res, 400, 'Organization ID is required.');

    let settings = await OrganizationSettings.findOne({ organizationId: orgId });
    if (!settings) {
      settings = new OrganizationSettings({ organizationId: orgId, ...req.body });
    } else {
      Object.assign(settings, req.body);
    }
    await settings.save();

    return successResponse(res, 200, 'Organization settings updated', settings);
  } catch (error) {
    next(error);
  }
};
