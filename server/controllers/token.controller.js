import Token from '../models/Token.js';
import Service from '../models/Service.js';
import Branch from '../models/Branch.js';
import Counter from '../models/Counter.js';
import Notification from '../models/Notification.js';
import ActivityLog from '../models/ActivityLog.js';
import TokenTransaction from '../models/TokenTransaction.js';
import Organization from '../models/Organization.js';
import User from '../models/User.js';
import { deductRegistrationToken } from '../services/tokenWallet.service.js';
import {
  notifyBookingConfirmation,
  notifyBookingCancelled,
} from '../services/notificationService.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';
import { formatTokenNumber, generateVerificationCode } from '../utils/tokenGenerator.js';
import { TOKEN_STATUS, ROLES } from '../config/constants.js';
import {
  emitToBranch,
  emitToUser,
  emitToToken,
  broadcastEvent,
} from '../sockets/socketHandler.js';

export const bookToken = async (req, res, next) => {
  try {
    const {
      organizationId,
      branchId,
      serviceId,
      bookingDate = new Date().toISOString().split('T')[0],
      appointmentTime,
      notes,
    } = req.body;

    const customerId = req.user ? req.user._id : null;
    const customerName = req.body.customerName || req.user?.name;
    const customerPhone = req.body.customerPhone || req.user?.phone;
    const customerEmail = req.body.customerEmail || req.user?.email;

    if (!organizationId || !branchId || !serviceId || !customerName) {
      return errorResponse(res, 400, 'Missing required booking information.');
    }

    const [branch, service] = await Promise.all([
      Branch.findById(branchId),
      Service.findById(serviceId),
    ]);

    const isBranchActive = branch && (branch.isActive !== false || branch.status === 'active');
    if (!isBranchActive) {
      return errorResponse(res, 404, 'Branch is unavailable or does not exist.');
    }
    const isServiceActive = service && (service.isActive !== false || service.status === 'active');
    if (!isServiceActive) {
      return errorResponse(res, 404, 'Selected service is not currently available.');
    }

    // Check daily token limit
    const existingTokensToday = await Token.countDocuments({
      branchId,
      serviceId,
      bookingDate,
      status: { $ne: TOKEN_STATUS.CANCELLED },
    });

    if (service.dailyTokenLimit > 0 && existingTokensToday >= service.dailyTokenLimit) {
      return errorResponse(
        res,
        400,
        `Daily token limit of ${service.dailyTokenLimit} reached for this service today.`
      );
    }

    // Atomic Organization Token Check & Deduction (1 registration = 1 token)
    const tokenDeduction = await deductRegistrationToken(organizationId, {
      customerName: customerName.trim(),
      serviceName: service.name,
      branchId,
    });

    if (!tokenDeduction.success) {
      return errorResponse(
        res,
        403,
        tokenDeduction.message ||
          'Organization token limit reached. New customer queue registrations are currently paused for this organization.',
        {
          code: 'TOKEN_LIMIT_REACHED',
          limitReached: tokenDeduction.limitReached || false,
          blocked: tokenDeduction.blocked || false,
          totalAvailable: 0,
        }
      );
    }

    // Sequence calculation
    const dailySequenceNumber = existingTokensToday + 1;
    const tokenNumber = formatTokenNumber(service.tokenPrefix || 'A', dailySequenceNumber);

    // Calculate queue position & estimated wait
    const waitingTokensCount = await Token.countDocuments({
      branchId,
      serviceId,
      bookingDate,
      status: TOKEN_STATUS.WAITING,
    });

    const queuePosition = waitingTokensCount + 1;
    const estDuration = service.estimatedDurationMinutes || 15;
    const estimatedWaitMinutes = (queuePosition - 1) * estDuration;

    const token = new Token({
      tokenNumber,
      dailySequenceNumber,
      organizationId,
      branchId,
      serviceId,
      customerId,
      customerName: customerName.trim(),
      customerPhone: customerPhone ? customerPhone.trim() : '',
      customerEmail: customerEmail ? customerEmail.trim() : '',
      status: TOKEN_STATUS.WAITING,
      queuePosition,
      estimatedWaitMinutes,
      estimatedDurationMinutes: estDuration,
      bookingDate,
      appointmentTime: appointmentTime || null,
      notes: notes || '',
      verificationCode: generateVerificationCode(),
      bookedAt: new Date(),
    });

    token.qrCodeData = JSON.stringify({
      tokenId: token._id,
      tokenNumber: token.tokenNumber,
      code: token.verificationCode,
      branchId,
    });

    await token.save();

    // Link created token ID to the audit transaction
    if (tokenDeduction.transactionId) {
      await TokenTransaction.updateOne(
        { _id: tokenDeduction.transactionId },
        { $set: { referenceId: token._id.toString() } }
      ).catch(() => {});
    }

    // Populate for response
    await token.populate([
      { path: 'organizationId', select: 'name' },
      { path: 'branchId', select: 'name code address' },
      { path: 'serviceId', select: 'name tokenPrefix estimatedDurationMinutes' },
    ]);

    // Send real-time events
    emitToBranch(branchId.toString(), 'token:booked', token);
    emitToBranch(branchId.toString(), 'queue:updated', { branchId, serviceId });

    if (customerId) {
      emitToUser(customerId.toString(), 'token:new', token);
    }

    // Trigger Centralized Email & In-App Notification (Customer + Org Admin)
    try {
      const [orgDoc, customerDoc] = await Promise.all([
        Organization.findById(organizationId),
        customerId ? User.findById(customerId) : null,
      ]);
      const customerPayload = customerDoc || {
        _id: customerId,
        name: customerName,
        email: customerEmail,
        phone: customerPhone,
      };
      notifyBookingConfirmation(token, customerPayload, orgDoc, service, branch).catch((e) =>
        console.error('[TokenController] Booking notification error:', e.message)
      );
    } catch (notifErr) {
      console.error('[TokenController] Error preparing booking notification:', notifErr.message);
    }

    await ActivityLog.create({
      userId: customerId,
      userRole: req.user?.role || ROLES.CUSTOMER,
      organizationId,
      branchId,
      action: 'BOOK_TOKEN',
      description: `Token ${token.tokenNumber} booked for ${customerName}.`,
    });

    return successResponse(res, 201, 'Token booked successfully.', token);
  } catch (error) {
    next(error);
  }
};

export const getTokens = async (req, res, next) => {
  try {
    const {
      customerId,
      branchId,
      organizationId,
      serviceId,
      status,
      date,
      search,
    } = req.query;

    const filter = {};

    if (customerId) filter.customerId = customerId;
    if (branchId) filter.branchId = branchId;
    if (organizationId) filter.organizationId = organizationId;
    if (serviceId) filter.serviceId = serviceId;
    if (status) filter.status = status;
    if (date) filter.bookingDate = date;
    if (search) {
      filter.$or = [
        { tokenNumber: { $regex: search, $options: 'i' } },
        { customerName: { $regex: search, $options: 'i' } },
        { customerPhone: { $regex: search, $options: 'i' } },
      ];
    }

    const tokens = await Token.find(filter)
      .populate('organizationId', 'name')
      .populate('branchId', 'name code address')
      .populate('serviceId', 'name tokenPrefix estimatedDurationMinutes')
      .populate('counterId', 'name counterNumber')
      .populate('staffId', 'name email')
      .sort({ createdAt: -1 });

    return successResponse(res, 200, 'Tokens retrieved', tokens);
  } catch (error) {
    next(error);
  }
};

export const getTokenById = async (req, res, next) => {
  try {
    const token = await Token.findById(req.params.id)
      .populate('organizationId', 'name email phone')
      .populate('branchId', 'name code address operatingHours')
      .populate('serviceId')
      .populate('counterId')
      .populate('staffId', 'name');

    if (!token) return errorResponse(res, 404, 'Token not found.');

    // If waiting, dynamically update live queue position
    if (token.status === TOKEN_STATUS.WAITING) {
      const ahead = await Token.countDocuments({
        branchId: token.branchId._id,
        serviceId: token.serviceId._id,
        bookingDate: token.bookingDate,
        status: TOKEN_STATUS.WAITING,
        createdAt: { $lt: token.createdAt },
      });
      token.queuePosition = ahead + 1;
      token.estimatedWaitMinutes = ahead * (token.serviceId.estimatedDurationMinutes || 15);
    }

    return successResponse(res, 200, 'Token retrieved', token);
  } catch (error) {
    next(error);
  }
};

export const cancelToken = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const token = await Token.findById(id);
    if (!token) return errorResponse(res, 404, 'Token not found.');

    if (token.status === TOKEN_STATUS.COMPLETED) {
      return errorResponse(res, 400, 'Completed tokens cannot be cancelled.');
    }

    token.status = TOKEN_STATUS.CANCELLED;
    token.cancellationReason = reason || 'Cancelled by user';
    await token.save();

    emitToBranch(token.branchId.toString(), 'queue:updated', {
      branchId: token.branchId,
      serviceId: token.serviceId,
    });
    emitToToken(token._id.toString(), 'token:cancelled', token);

    // Trigger Cancellation Notification to Customer and Organization Admin
    try {
      const [orgDoc, customerDoc] = await Promise.all([
        Organization.findById(token.organizationId),
        token.customerId ? User.findById(token.customerId) : null,
      ]);
      const customerPayload = customerDoc || {
        _id: token.customerId,
        name: token.customerName,
        email: token.customerEmail,
      };
      notifyBookingCancelled(
        token,
        customerPayload,
        orgDoc,
        req.user?.name || 'Authorized User',
        reason
      ).catch((e) => console.error('[TokenController] Cancellation notification error:', e.message));
    } catch (notifErr) {
      console.error('[TokenController] Error preparing cancellation notification:', notifErr.message);
    }

    return successResponse(res, 200, 'Token cancelled successfully', token);
  } catch (error) {
    next(error);
  }
};
