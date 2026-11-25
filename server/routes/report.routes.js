import { Router } from 'express';
import {
  getSuperAdminAnalytics,
  getOrgAdminAnalytics,
} from '../controllers/report.controller.js';
import { authenticate } from '../middleware/auth.js';
import { requireSuperAdmin, requireOrgAdmin } from '../middleware/rbac.js';

const router = Router();

router.get('/super-admin', authenticate, requireSuperAdmin, getSuperAdminAnalytics);
router.get('/org-admin', authenticate, requireOrgAdmin, getOrgAdminAnalytics);

export default router;
