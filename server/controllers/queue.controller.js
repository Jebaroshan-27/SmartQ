import Token from '../models/Token.js';
import Counter from '../models/Counter.js';
import Notification from '../models/Notification.js';
import ActivityLog from '../models/ActivityLog.js';
import Organization from '../models/Organization.js';
import User from '../models/User.js';
import {
  notifyYourTurn,
  notifyTurnApproaching,
  notifyQueueCompleted,
} from '../services/notificationService.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';
import { TOKEN_STATUS, COUNTER_STATUS } from '../config/constants.js';
import {
  emitToBranch,
  emitToUser,
  emitToToken,
  broadcastEvent,
} from '../sockets/socketHandler.js';

export const getLiveQueue = async (req, res, next) => {
  try {
    const { branchId } = req.params;
    const { serviceId } = req.query;

    const today = new Date().toISOString().split('T')[0];
    const filter = {
      branchId,
      bookingDate: today,
      status: { $in: [TOKEN_STATUS.WAITING, TOKEN_STATUS.CALLED, TOKEN_STATUS.SERVING] },
    };

    if (serviceId) {
      filter.serviceId = serviceId;
    }

    const tokens = await Token.find(filter)
      .populate('serviceId', 'name tokenPrefix estimatedDurationMinutes')
      .populate('counterId', 'name counterNumber')
      .populate('staffId', 'name')
      .sort({ dailySequenceNumber: 1 });

    return successResponse(res, 200, 'Live queue retrieved', tokens);
  } catch (error) {
    next(error);
  }
};

export const callNext = async (req, res, next) => {
  try {
    const { counterId } = req.body;
    if (!counterId) {
      return errorResponse(res, 400, 'Counter ID is required to call next token.');
    }

    const counter = await Counter.findById(counterId);
    if (!counter) {
      return errorResponse(res, 404, 'Counter not found.');
    }

    const today = new Date().toISOString().split('T')[0];

    // Find the next waiting token for this counter's branch & optional service
    const filter = {
      branchId: counter.branchId,
      bookingDate: today,
      status: TOKEN_STATUS.WAITING,
    };
    if (counter.serviceId) {
      filter.serviceId = counter.serviceId;
    }

    const nextToken = await Token.findOne(filter).sort({ dailySequenceNumber: 1 });
    if (!nextToken) {
      return errorResponse(res, 404, 'No waiting customers in the queue.');
    }

    // Update token
    nextToken.status = TOKEN_STATUS.CALLED;
    nextToken.calledAt = new Date();
    nextToken.counterId = counter._id;
    nextToken.staffId = req.user ? req.user._id : counter.currentStaffId;
    nextToken.callCount = (nextToken.callCount || 0) + 1;
    await nextToken.save();

    // Update counter
    counter.activeTokenId = nextToken._id;
    counter.status = COUNTER_STATUS.SERVING;
    await counter.save();

    await nextToken.populate([
      { path: 'serviceId', select: 'name tokenPrefix' },
      { path: 'counterId', select: 'name counterNumber' },
      { path: 'staffId', select: 'name' },
    ]);

    // Real-time broadcasts
    emitToBranch(counter.branchId.toString(), 'token:called', {
      token: nextToken,
      counter,
    });
    emitToBranch(counter.branchId.toString(), 'queue:updated', {
      branchId: counter.branchId,
      serviceId: nextToken.serviceId,
    });
    emitToToken(nextToken._id.toString(), 'token:updated', nextToken);

    // Trigger Customer "Your Turn" Email & In-App Notification
    try {
      const [orgDoc, customerDoc] = await Promise.all([
        Organization.findById(nextToken.organizationId),
        nextToken.customerId ? User.findById(nextToken.customerId) : null,
      ]);
      const customerPayload = customerDoc || {
        _id: nextToken.customerId,
        name: nextToken.customerName,
        email: nextToken.customerEmail,
      };
      notifyYourTurn(nextToken, customerPayload, orgDoc, counter, nextToken.staffId).catch((e) =>
        console.error('[QueueController] Your turn notification error:', e.message)
      );

      // Trigger "Turn Approaching" for the next 1-2 waiting customers
      Token.find({
        branchId: counter.branchId,
        bookingDate: today,
        status: TOKEN_STATUS.WAITING,
      })
        .sort({ dailySequenceNumber: 1 })
        .limit(2)
        .then(async (upcomingTokens) => {
          for (let i = 0; i < upcomingTokens.length; i++) {
            const upToken = upcomingTokens[i];
            const peopleAhead = i + 1;
            const estWait = peopleAhead * (upToken.estimatedDurationMinutes || 15);
            const [uOrg, uCust] = await Promise.all([
              Organization.findById(upToken.organizationId),
              upToken.customerId ? User.findById(upToken.customerId) : null,
            ]);
            const uCustPayload = uCust || {
              _id: upToken.customerId,
              name: upToken.customerName,
              email: upToken.customerEmail,
            };
            notifyTurnApproaching(upToken, uCustPayload, uOrg, peopleAhead, estWait).catch(() => {});
          }
        })
        .catch(() => {});
    } catch (notifErr) {
      console.error('[QueueController] Error sending callNext notification:', notifErr.message);
    }

    return successResponse(res, 200, `Token ${nextToken.tokenNumber} called to Counter ${counter.counterNumber}`, {
      token: nextToken,
      counter,
    });
  } catch (error) {
    next(error);
  }
};

export const recallToken = async (req, res, next) => {
  try {
    const { tokenId } = req.params;
    const token = await Token.findById(tokenId)
      .populate('serviceId')
      .populate('counterId')
      .populate('staffId');

    if (!token) return errorResponse(res, 404, 'Token not found.');

    token.callCount = (token.callCount || 0) + 1;
    await token.save();

    emitToBranch(token.branchId.toString(), 'token:called', {
      token,
      counter: token.counterId,
    });

    if (token.customerId) {
      emitToUser(token.customerId.toString(), 'token:recalled', token);
    }

    // Trigger Recall Notification
    Promise.all([
      Organization.findById(token.organizationId),
      token.customerId ? User.findById(token.customerId) : null,
    ])
      .then(([orgDoc, customerDoc]) => {
        const customerPayload = customerDoc || {
          _id: token.customerId,
          name: token.customerName,
          email: token.customerEmail,
        };
        notifyYourTurn(token, customerPayload, orgDoc, token.counterId, token.staffId).catch(() => {});
      })
      .catch(() => {});

    return successResponse(res, 200, `Token ${token.tokenNumber} recalled.`, token);
  } catch (error) {
    next(error);
  }
};

export const startServing = async (req, res, next) => {
  try {
    const { tokenId } = req.params;
    const token = await Token.findById(tokenId);
    if (!token) return errorResponse(res, 404, 'Token not found.');

    token.status = TOKEN_STATUS.SERVING;
    token.servingStartedAt = new Date();
    await token.save();

    emitToBranch(token.branchId.toString(), 'token:serving', token);
    emitToToken(token._id.toString(), 'token:updated', token);

    return successResponse(res, 200, 'Service started', token);
  } catch (error) {
    next(error);
  }
};

export const completeToken = async (req, res, next) => {
  try {
    const { tokenId } = req.params;
    const token = await Token.findById(tokenId);
    if (!token) return errorResponse(res, 404, 'Token not found.');

    token.status = TOKEN_STATUS.COMPLETED;
    token.completedAt = new Date();
    if (token.servingStartedAt) {
      token.actualDurationMinutes = Math.round(
        (token.completedAt - token.servingStartedAt) / 60000
      );
    }
    await token.save();

    // Release counter active token
    if (token.counterId) {
      await Counter.findByIdAndUpdate(token.counterId, {
        activeTokenId: null,
        status: COUNTER_STATUS.OPEN,
      });
    }

    emitToBranch(token.branchId.toString(), 'token:completed', token);
    emitToBranch(token.branchId.toString(), 'queue:updated', {
      branchId: token.branchId,
      serviceId: token.serviceId,
    });
    emitToToken(token._id.toString(), 'token:completed', token);

    // Trigger Completion Email & In-App Notification
    Promise.all([
      Organization.findById(token.organizationId),
      token.customerId ? User.findById(token.customerId) : null,
    ])
      .then(([orgDoc, customerDoc]) => {
        const customerPayload = customerDoc || {
          _id: token.customerId,
          name: token.customerName,
          email: token.customerEmail,
        };
        notifyQueueCompleted(token, customerPayload, orgDoc).catch(() => {});
      })
      .catch(() => {});

    return successResponse(res, 200, 'Token completed successfully', token);
  } catch (error) {
    next(error);
  }
};

export const markNoShow = async (req, res, next) => {
  try {
    const { tokenId } = req.params;
    const token = await Token.findById(tokenId);
    if (!token) return errorResponse(res, 404, 'Token not found.');

    token.status = TOKEN_STATUS.NO_SHOW;
    await token.save();

    if (token.counterId) {
      await Counter.findByIdAndUpdate(token.counterId, {
        activeTokenId: null,
        status: COUNTER_STATUS.OPEN,
      });
    }

    emitToBranch(token.branchId.toString(), 'token:no_show', token);
    emitToBranch(token.branchId.toString(), 'queue:updated', {
      branchId: token.branchId,
      serviceId: token.serviceId,
    });
    emitToToken(token._id.toString(), 'token:updated', token);

    return successResponse(res, 200, 'Token marked as No Show', token);
  } catch (error) {
    next(error);
  }
};
