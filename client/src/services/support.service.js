import storage, { STORAGE_KEYS } from './storage';
import { generateId } from '../utils/crypto';
import activityService from './activity.service';
import api from './api';

class SupportService {
  getAll() {
    return storage.getAll(STORAGE_KEYS.SUPPORT_TICKETS);
  }

  getByUser(userId) {
    return storage.query(
      STORAGE_KEYS.SUPPORT_TICKETS,
      (t) => String(t.userId) === String(userId)
    );
  }

  getById(id) {
    return storage.getById(STORAGE_KEYS.SUPPORT_TICKETS, id);
  }

  async createTicket({
    userId,
    userName,
    userEmail,
    userRole,
    subject,
    category,
    message,
    priority = 'medium',
  }) {
    try {
      const res = await api.post('/support', {
        subject,
        message,
        category,
        priority,
      });

      if (res?.data) {
        const doc = res.data;
        const norm = {
          ...doc,
          id: doc._id || doc.id,
          userName: userName || 'User',
          userEmail: userEmail || '',
          userRole: userRole || 'customer',
        };
        storage.insert(STORAGE_KEYS.SUPPORT_TICKETS, norm);
        return norm;
      }
    } catch {
      // Fallback
    }

    const tickets = this.getAll();
    const nextSeq = tickets.length + 1001;
    const ticketNumber = `TICK-${nextSeq}`;

    const newTicket = {
      id: generateId('tck'),
      ticketNumber,
      userId,
      userName: userName || 'User',
      userEmail: userEmail || '',
      userRole: userRole || 'customer',
      subject: subject.trim(),
      category: category || 'General Support',
      message: message.trim(),
      priority,
      status: 'open',
      replies: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    storage.insert(STORAGE_KEYS.SUPPORT_TICKETS, newTicket);

    activityService.log(
      { id: userId, name: userName, role: userRole },
      'CREATE_TICKET',
      `Created support ticket ${ticketNumber}: "${subject}".`
    );

    return newTicket;
  }

  async addReply(ticketId, payload) {
    try {
      await api.post(`/support/${ticketId}/reply`, {
        message: payload.message,
      });
    } catch {
      // Fallback
    }

    const ticket = this.getById(ticketId);
    if (!ticket) throw new Error('Ticket not found.');

    const reply = {
      id: generateId('rpl'),
      senderId: payload.senderId || payload.authorId || 'system',
      senderName: payload.senderName || payload.authorName || 'User',
      senderRole: payload.senderRole || payload.role || 'user',
      authorName: payload.senderName || payload.authorName || 'User',
      role: payload.senderRole || payload.role || 'user',
      message: (payload.message || '').trim(),
      createdAt: payload.createdAt || new Date().toISOString(),
    };

    const replies = [...(ticket.replies || []), reply];
    return storage.update(STORAGE_KEYS.SUPPORT_TICKETS, ticketId, {
      replies,
      updatedAt: new Date().toISOString(),
    });
  }

  async updateStatus(ticketId, status, actorUser) {
    try {
      await api.patch(`/support/${ticketId}/status`, { status });
    } catch {
      // Fallback
    }

    const updated = storage.update(STORAGE_KEYS.SUPPORT_TICKETS, ticketId, {
      status,
      updatedAt: new Date().toISOString(),
    });

    activityService.log(
      actorUser,
      'UPDATE_TICKET_STATUS',
      `Support ticket status changed to ${status}.`
    );

    return updated;
  }
}

export const supportService = new SupportService();
export default supportService;
