import { Router } from 'express';
import {
  getStaff,
  createStaff,
  updateStaff,
  deleteStaff,
} from '../controllers/staff.controller.js';
import { authenticate } from '../middleware/auth.js';
import { requireOrgAdmin } from '../middleware/rbac.js';

const router = Router();

router.get('/', authenticate, getStaff);
router.post('/', authenticate, requireOrgAdmin, createStaff);
router.put('/:id', authenticate, requireOrgAdmin, updateStaff);
router.delete('/:id', authenticate, requireOrgAdmin, deleteStaff);

export default router;
