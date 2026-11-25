import { Router } from 'express';
import {
  getPlatformSettings,
  updatePlatformSettings,
  getOrgSettings,
  updateOrgSettings,
} from '../controllers/settings.controller.js';
import { authenticate } from '../middleware/auth.js';
import { requireSuperAdmin, requireOrgAdmin } from '../middleware/rbac.js';

const router = Router();

router.get('/platform', authenticate, requireSuperAdmin, getPlatformSettings);
router.put('/platform', authenticate, requireSuperAdmin, updatePlatformSettings);

router.get('/org/:organizationId?', authenticate, requireOrgAdmin, getOrgSettings);
router.put('/org/:organizationId?', authenticate, requireOrgAdmin, updateOrgSettings);

export default router;
