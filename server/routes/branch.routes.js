import { Router } from 'express';
import {
  getBranches,
  getBranchById,
  createBranch,
  updateBranch,
  deleteBranch,
} from '../controllers/branch.controller.js';
import { authenticate, optionalAuth } from '../middleware/auth.js';
import { requireOrgAdmin } from '../middleware/rbac.js';

const router = Router();

router.get('/', optionalAuth, getBranches);
router.get('/:id', optionalAuth, getBranchById);
router.post('/', authenticate, requireOrgAdmin, createBranch);
router.put('/:id', authenticate, requireOrgAdmin, updateBranch);
router.delete('/:id', authenticate, requireOrgAdmin, deleteBranch);

export default router;
