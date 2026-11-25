import { Router } from 'express';
import {
  getCounters,
  getCounterById,
  createCounter,
  updateCounter,
  updateCounterStatus,
  assignStaffToCounter,
  deleteCounter,
} from '../controllers/counter.controller.js';
import { authenticate, optionalAuth } from '../middleware/auth.js';
import { requireStaff, requireOrgAdmin } from '../middleware/rbac.js';

const router = Router();

router.get('/', optionalAuth, getCounters);
router.get('/:id', optionalAuth, getCounterById);
router.post('/', authenticate, requireOrgAdmin, createCounter);
router.put('/:id', authenticate, requireStaff, updateCounter);
router.patch('/:id/status', authenticate, requireStaff, updateCounterStatus);
router.patch('/:id/assign', authenticate, requireOrgAdmin, assignStaffToCounter);
router.delete('/:id', authenticate, requireOrgAdmin, deleteCounter);

export default router;
