import User from '../models/User.js';
import StaffAssignment from '../models/StaffAssignment.js';
import ActivityLog from '../models/ActivityLog.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';
import { ROLES } from '../config/constants.js';

export const getStaff = async (req, res, next) => {
  try {
    const { organizationId, branchId } = req.query;
    const filter = { role: ROLES.STAFF };

    if (req.user.role === ROLES.ORG_ADMIN) {
      filter.organizationId = req.user.organizationId;
    } else if (organizationId) {
      filter.organizationId = organizationId;
    }

    if (branchId) {
      filter.branchId = branchId;
    }

    const staff = await User.find(filter)
      .populate('branchId', 'name code')
      .select('-password')
      .sort({ name: 1 });

    return successResponse(res, 200, 'Staff retrieved', staff);
  } catch (error) {
    next(error);
  }
};

export const createStaff = async (req, res, next) => {
  try {
    const { name, email, phone, password, branchId, counterId } = req.body;
    let organizationId = req.body.organizationId;
    if (req.user.role === ROLES.ORG_ADMIN) {
      organizationId = req.user.organizationId;
    }

    if (!name || !email || !password || !organizationId) {
      return errorResponse(res, 400, 'Name, email, password, and organizationId are required.');
    }

    const existing = await User.findOne({ email: email.trim().toLowerCase() });
    if (existing) {
      return errorResponse(res, 409, 'A user with this email already exists.');
    }

    const user = new User({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone ? phone.trim() : '',
      password,
      role: ROLES.STAFF,
      organizationId,
      branchId: branchId || null,
      status: 'active',
    });

    await user.save();

    if (branchId) {
      await StaffAssignment.create({
        userId: user._id,
        organizationId,
        branchId,
        counterId: counterId || null,
        status: 'active',
        assignedBy: req.user._id,
      });
    }

    try {
      await ActivityLog.create({
        actorId: req.user._id,
        userId: req.user._id,
        actorName: req.user.name,
        actorRole: req.user.role,
        userRole: req.user.role,
        organizationId,
        action: 'CREATE_STAFF',
        description: `Created staff member ${user.name} (${user.email}).`,
        details: `Created staff member ${user.name}.`,
      });
    } catch {
      // Non-fatal
    }

    return successResponse(res, 201, 'Staff member created successfully', user);
  } catch (error) {
    next(error);
  }
};

export const updateStaff = async (req, res, next) => {
  try {
    const { id } = req.params;
    const staff = await User.findById(id);
    if (!staff || staff.role !== ROLES.STAFF) {
      return errorResponse(res, 404, 'Staff member not found.');
    }

    if (
      req.user.role !== ROLES.SUPER_ADMIN &&
      staff.organizationId?.toString() !== req.user.organizationId?.toString()
    ) {
      return errorResponse(res, 403, 'Permission denied.');
    }

    const { name, phone, branchId, status, password } = req.body;
    if (name) staff.name = name.trim();
    if (phone !== undefined) staff.phone = phone.trim();
    if (branchId !== undefined) staff.branchId = branchId;
    if (status) staff.status = status;
    if (password) staff.password = password; // triggers pre-save bcrypt hash

    await staff.save();

    return successResponse(res, 200, 'Staff member updated successfully', staff);
  } catch (error) {
    next(error);
  }
};

export const deleteStaff = async (req, res, next) => {
  try {
    const { id } = req.params;
    const staff = await User.findById(id);
    if (!staff || staff.role !== ROLES.STAFF) {
      return errorResponse(res, 404, 'Staff member not found.');
    }

    if (
      req.user.role !== ROLES.SUPER_ADMIN &&
      staff.organizationId?.toString() !== req.user.organizationId?.toString()
    ) {
      return errorResponse(res, 403, 'Permission denied.');
    }

    await User.findByIdAndDelete(id);
    await StaffAssignment.deleteMany({ userId: id });

    return successResponse(res, 200, 'Staff member removed.');
  } catch (error) {
    next(error);
  }
};
