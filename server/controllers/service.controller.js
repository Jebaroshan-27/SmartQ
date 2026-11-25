import Service from '../models/Service.js';
import ServiceCategory from '../models/ServiceCategory.js';
import Branch from '../models/Branch.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';
import { ROLES } from '../config/constants.js';

// CATEGORIES
export const getCategories = async (req, res, next) => {
  try {
    const { organizationId } = req.query;
    const filter = { isActive: true };
    if (organizationId) {
      filter.$or = [{ isPlatformStandard: true }, { organizationId }];
    }
    const categories = await ServiceCategory.find(filter).sort({ name: 1 });
    return successResponse(res, 200, 'Categories retrieved', categories);
  } catch (error) {
    next(error);
  }
};

export const createCategory = async (req, res, next) => {
  try {
    const { name, code, description, icon, organizationId } = req.body;
    if (!name) return errorResponse(res, 400, 'Category name is required.');

    const category = new ServiceCategory({
      name: name.trim(),
      code: code ? code.trim().toUpperCase() : name.substring(0, 4).toUpperCase(),
      description: description || '',
      icon: icon || 'Folder',
      isPlatformStandard: req.user.role === ROLES.SUPER_ADMIN,
      organizationId: req.user.role === ROLES.ORG_ADMIN ? req.user.organizationId : organizationId,
    });

    await category.save();
    return successResponse(res, 201, 'Category created', category);
  } catch (error) {
    next(error);
  }
};

// SERVICES
export const getServices = async (req, res, next) => {
  try {
    const { organizationId, branchId, categoryId, isActive } = req.query;
    const filter = {};

    if (organizationId) filter.organizationId = organizationId;
    if (branchId) filter.branches = branchId;
    if (categoryId) filter.categoryId = categoryId;
    if (isActive !== undefined) filter.isActive = isActive === 'true';

    const services = await Service.find(filter)
      .populate('categoryId', 'name icon')
      .populate('branches', 'name code')
      .sort({ name: 1 });

    return successResponse(res, 200, 'Services retrieved', services);
  } catch (error) {
    next(error);
  }
};

export const getServiceById = async (req, res, next) => {
  try {
    const service = await Service.findById(req.params.id)
      .populate('categoryId')
      .populate('branches');
    if (!service) return errorResponse(res, 404, 'Service not found.');
    return successResponse(res, 200, 'Service retrieved', service);
  } catch (error) {
    next(error);
  }
};

export const createService = async (req, res, next) => {
  try {
    const {
      name,
      description,
      categoryId,
      tokenPrefix,
      estimatedDurationMinutes,
      branches,
      requirements,
      dailyTokenLimit,
    } = req.body;

    let organizationId = req.body.organizationId;
    if (req.user.role === ROLES.ORG_ADMIN) {
      organizationId = req.user.organizationId;
    }

    if (!name || !organizationId) {
      return errorResponse(res, 400, 'Name and organizationId are required.');
    }

    const service = new Service({
      organizationId,
      name: name.trim(),
      description: description || '',
      categoryId: categoryId || null,
      tokenPrefix: (tokenPrefix || name.substring(0, 1) || 'A').toUpperCase(),
      estimatedDurationMinutes: Number(estimatedDurationMinutes) || 15,
      branches: branches || [],
      requirements: requirements || [],
      dailyTokenLimit: Number(dailyTokenLimit) || 0,
      isActive: true,
    });

    await service.save();

    // Also link service to branches
    if (branches && branches.length > 0) {
      await Branch.updateMany(
        { _id: { $in: branches } },
        { $addToSet: { services: service._id } }
      );
    }

    return successResponse(res, 201, 'Service created successfully', service);
  } catch (error) {
    next(error);
  }
};

export const updateService = async (req, res, next) => {
  try {
    const { id } = req.params;
    const service = await Service.findById(id);
    if (!service) return errorResponse(res, 404, 'Service not found.');

    if (
      req.user.role !== ROLES.SUPER_ADMIN &&
      service.organizationId.toString() !== req.user.organizationId?.toString()
    ) {
      return errorResponse(res, 403, 'Permission denied.');
    }

    Object.assign(service, req.body);
    await service.save();

    return successResponse(res, 200, 'Service updated successfully', service);
  } catch (error) {
    next(error);
  }
};

export const deleteService = async (req, res, next) => {
  try {
    const { id } = req.params;
    const service = await Service.findById(id);
    if (!service) return errorResponse(res, 404, 'Service not found.');

    if (
      req.user.role !== ROLES.SUPER_ADMIN &&
      service.organizationId.toString() !== req.user.organizationId?.toString()
    ) {
      return errorResponse(res, 403, 'Permission denied.');
    }

    await Service.findByIdAndDelete(id);
    return successResponse(res, 200, 'Service deleted successfully.');
  } catch (error) {
    next(error);
  }
};
