import { Router } from 'express';
import {
  getTickets,
  getTicketById,
  createTicket,
  addReply,
  updateTicketStatus,
} from '../controllers/support.controller.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.get('/', authenticate, getTickets);
router.get('/:id', authenticate, getTicketById);
router.post('/', authenticate, createTicket);
router.post('/:id/reply', authenticate, addReply);
router.patch('/:id/status', authenticate, updateTicketStatus);

export default router;
