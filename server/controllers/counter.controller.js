import Counter from '../models/Counter.js';
import StaffAssignment from '../models/StaffAssignment.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';
import { ROLES, COUNTER_STATUS } from '../config/constants.js';
import { emitToBranch, broadcastEvent } from '../sockets/socketHandler.js';

export const getCounters = async (req, res, next) => {
  try {
    const { branchId, organizationId, status } = req.query;
    const filter = {};

    if (branchId) filter.branchId = branchId;
    if (organizationId) filter.organizationId = organizationId;
    if (status) filter.status = status;

    const counters = await Counter.find(filter)
      .populate('currentStaffId', 'name email phone avatar')
      .populate('activeTokenId', 'tokenNumber customerName customerPhone status')
      .populate('serviceId', 'name tokenPrefix')
      .sort({ counterNumber: 1 });

    return successResponse(res, 200, 'Counters retrieved', counters);
  } catch (error) {
    next(error);
  }
};

export const getCounterById = async (req, res, next) => {
  try {
    const counter = await Counter.findById(req.params.id)
      .populate('currentStaffId', 'name email')
      .populate('activeTokenId')
      .populate('serviceId');

    if (!counter) return errorResponse(res, 404, 'Counter not found.');
    return successResponse(res, 200, 'Counter retrieved', counter);
  } catch (error) {
    next(error);
  }
};

export const createCounter = async (req, res, next) => {
  try {
    const { name, counterNumber, branchId, serviceId } = req.body;
    let organizationId = req.body.organizationId;
    if (req.user.role === ROLES.ORG_ADMIN) {
      organizationId = req.user.organizationId;
    }

    if (!name || !counterNumber || !branchId || !organizationId) {
      return errorResponse(res, 400, 'Name, counterNumber, branchId, and organizationId are required.');
    }

    const counter = new Counter({
      organizationId,
      branchId,
      name: name.trim(),
      counterNumber: Number(counterNumber),
      serviceId: serviceId || null,
      status: COUNTER_STATUS.CLOSED,
    });

    await counter.save();
    emitToBranch(branchId, 'counter:updated', counter);

    return successResponse(res, 201, 'Counter created successfully', counter);
  } catch (error) {
    next(error);
  }
};

export const updateCounter = async (req, res, next) => {
  try {
    const { id } = req.params;
    const counter = await Counter.findById(id);
    if (!counter) return errorResponse(res, 404, 'Counter not found.');

    Object.assign(counter, req.body);
    await counter.save();

    emitToBranch(counter.branchId.toString(), 'counter:updated', counter);

    return successResponse(res, 200, 'Counter updated successfully', counter);
  } catch (error) {
    next(error);
  }
};

export const updateCounterStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!Object.values(COUNTER_STATUS).includes(status)) {
      return errorResponse(res, 400, 'Invalid counter status.');
    }

    const counter = await Counter.findById(id);
    if (!counter) return errorResponse(res, 404, 'Counter not found.');

    counter.status = status;
    if (status === COUNTER_STATUS.CLOSED) {
      counter.currentStaffId = null;
      counter.activeTokenId = null;
    }
    await counter.save();

    emitToBranch(counter.branchId.toString(), 'counter:updated', counter);

    return successResponse(res, 200, 'Counter status updated', counter);
  } catch (error) {
    next(error);
  }
};

export const assignStaffToCounter = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { staffId } = req.body;

    const counter = await Counter.findById(id);
    if (!counter) return errorResponse(res, 404, 'Counter not found.');

    counter.currentStaffId = staffId || null;
    if (staffId && counter.status === COUNTER_STATUS.CLOSED) {
      counter.status = COUNTER_STATUS.OPEN;
    }
    await counter.save();

    emitToBranch(counter.branchId.toString(), 'counter:updated', counter);

    return successResponse(res, 200, 'Staff assigned to counter', counter);
  } catch (error) {
    next(error);
  }
};

export const deleteCounter = async (req, res, next) => {
  try {
    const { id } = req.params;
    const counter = await Counter.findById(id);
    if (!counter) return errorResponse(res, 404, 'Counter not found.');

    await Counter.findByIdAndDelete(id);
    emitToBranch(counter.branchId.toString(), 'counter:deleted', { counterId: id });

    return successResponse(res, 200, 'Counter deleted successfully.');
  } catch (error) {
    next(error);
  }
};
