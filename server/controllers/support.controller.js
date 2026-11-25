import SupportTicket from '../models/SupportTicket.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';
import { ROLES } from '../config/constants.js';

export const getTickets = async (req, res, next) => {
  try {
    const filter = {};
    if (req.user.role === ROLES.CUSTOMER || req.user.role === ROLES.STAFF) {
      filter.userId = req.user._id;
    } else if (req.user.role === ROLES.ORG_ADMIN) {
      filter.$or = [{ userId: req.user._id }, { organizationId: req.user.organizationId }];
    }
    // Super admin can see all tickets

    const tickets = await SupportTicket.find(filter)
      .populate('userId', 'name email role')
      .populate('organizationId', 'name')
      .sort({ updatedAt: -1 });

    return successResponse(res, 200, 'Support tickets retrieved', tickets);
  } catch (error) {
    next(error);
  }
};

export const getTicketById = async (req, res, next) => {
  try {
    const ticket = await SupportTicket.findById(req.params.id)
      .populate('userId', 'name email role')
      .populate('organizationId', 'name')
      .populate('replies.userId', 'name role');

    if (!ticket) return errorResponse(res, 404, 'Ticket not found.');
    return successResponse(res, 200, 'Ticket retrieved', ticket);
  } catch (error) {
    next(error);
  }
};

export const createTicket = async (req, res, next) => {
  try {
    const { subject, message, category, priority } = req.body;
    if (!subject || !message) {
      return errorResponse(res, 400, 'Subject and message are required.');
    }

    const count = await SupportTicket.countDocuments();
    const ticketNumber = `TICK-${String(count + 1001).padStart(5, '0')}`;
    const allowedPriorities = ['low', 'medium', 'high', 'urgent'];
    const normalizedPriority = allowedPriorities.includes(String(priority).toLowerCase())
      ? String(priority).toLowerCase()
      : 'medium';

    const ticket = new SupportTicket({
      ticketNumber,
      userId: req.user._id,
      userName: req.user.name || 'SmartQ User',
      userEmail: req.user.email || 'user@smartq.io',
      userRole: req.user.role || 'customer',
      organizationId: req.user.organizationId || null,
      subject: subject.trim(),
      message: message.trim(),
      category: category || 'General Support',
      priority: normalizedPriority,
      status: 'open',
    });

    await ticket.save();
    return successResponse(res, 201, 'Support ticket submitted successfully', ticket);
  } catch (error) {
    next(error);
  }
};

export const addReply = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { message } = req.body;
    if (!message) return errorResponse(res, 400, 'Reply message is required.');

    const ticket = await SupportTicket.findById(id);
    if (!ticket) return errorResponse(res, 404, 'Ticket not found.');

    ticket.replies.push({
      authorId: req.user._id,
      authorName: req.user.name || 'Support User',
      role: req.user.role || 'customer',
      message: message.trim(),
      createdAt: new Date(),
    });

    ticket.updatedAt = new Date();
    await ticket.save();

    return successResponse(res, 200, 'Reply added', ticket);
  } catch (error) {
    next(error);
  }
};

export const updateTicketStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const ticket = await SupportTicket.findByIdAndUpdate(
      id,
      { status, updatedAt: new Date() },
      { new: true }
    );
    if (!ticket) return errorResponse(res, 404, 'Ticket not found.');

    return successResponse(res, 200, 'Ticket status updated', ticket);
  } catch (error) {
    next(error);
  }
};
