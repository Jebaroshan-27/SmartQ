import Branch from '../models/Branch.js';
import ActivityLog from '../models/ActivityLog.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';
import { ROLES } from '../config/constants.js';

export const getBranches = async (req, res, next) => {
  try {
    const { organizationId, city, isActive } = req.query;
    const filter = {};

    if (organizationId) filter.organizationId = organizationId;
    if (city) filter.city = { $regex: city, $options: 'i' };
    if (isActive !== undefined) filter.status = isActive === 'true' ? 'active' : 'inactive';

    const branches = await Branch.find(filter)
      .populate('organizationId', 'name category')
      .populate('services', 'name tokenPrefix estimatedDurationMinutes')
      .sort({ name: 1 });

    return successResponse(res, 200, 'Branches retrieved', branches);
  } catch (error) {
    next(error);
  }
};

export const getBranchById = async (req, res, next) => {
  try {
    const branch = await Branch.findById(req.params.id)
      .populate('organizationId', 'name category email phone')
      .populate('services');

    if (!branch) {
      return errorResponse(res, 404, 'Branch not found.');
    }

    return successResponse(res, 200, 'Branch retrieved', branch);
  } catch (error) {
    next(error);
  }
};

export const createBranch = async (req, res, next) => {
  try {
    const { name, code, phone, email, address, city, operatingHours, services } = req.body;
    let organizationId = req.body.organizationId;

    if (req.user.role === ROLES.ORG_ADMIN) {
      organizationId = req.user.organizationId;
    }

    if (!name || !organizationId) {
      return errorResponse(res, 400, 'Branch name and organizationId are required.');
    }

    const strAddress = typeof address === 'string' ? address : address?.street || '';
    const strCity = city || (typeof address === 'object' ? address?.city || '' : '') || '';
    const strHours =
      typeof operatingHours === 'string' && operatingHours.trim()
        ? operatingHours.trim()
        : '9:00 AM - 5:00 PM';

    const branch = new Branch({
      organizationId,
      name: name.trim(),
      code: code ? code.trim().toUpperCase() : name.substring(0, 3).toUpperCase(),
      phone: phone || '',
      email: email || '',
      address: strAddress,
      city: strCity,
      operatingHours: strHours,
      services: services || [],
      status: 'active',
    });

    await branch.save();

    try {
      await ActivityLog.create({
        actorId: req.user._id,
        userId: req.user._id,
        organizationId,
        branchId: branch._id,
        actorRole: req.user.role,
        userRole: req.user.role,
        action: 'CREATE_BRANCH',
        description: `Created new branch "${branch.name}".`,
        details: `Created new branch "${branch.name}".`,
      });
    } catch {
      // Non-fatal
    }

    return successResponse(res, 201, 'Branch created successfully', branch);
  } catch (error) {
    next(error);
  }
};

export const updateBranch = async (req, res, next) => {
  try {
    const { id } = req.params;
    const branch = await Branch.findById(id);
    if (!branch) {
      return errorResponse(res, 404, 'Branch not found.');
    }

    // Tenant check
    if (
      req.user.role !== ROLES.SUPER_ADMIN &&
      branch.organizationId.toString() !== req.user.organizationId?.toString()
    ) {
      return errorResponse(res, 403, 'Permission denied.');
    }

    Object.assign(branch, req.body);
    await branch.save();

    return successResponse(res, 200, 'Branch updated successfully', branch);
  } catch (error) {
    next(error);
  }
};

export const deleteBranch = async (req, res, next) => {
  try {
    const { id } = req.params;
    const branch = await Branch.findById(id);
    if (!branch) {
      return errorResponse(res, 404, 'Branch not found.');
    }

    if (
      req.user.role !== ROLES.SUPER_ADMIN &&
      branch.organizationId.toString() !== req.user.organizationId?.toString()
    ) {
      return errorResponse(res, 403, 'Permission denied.');
    }

    await Branch.findByIdAndDelete(id);

    return successResponse(res, 200, 'Branch deleted successfully.');
  } catch (error) {
    next(error);
  }
};
