import { Router } from 'express';
import {
  getOrganizations,
  getNearbyOrganizations,
  getOrganizationById,
  getMyOrganization,
  updateOrganization,
  approveOrganization,
  rejectOrganization,
  suspendOrganization,
} from '../controllers/organization.controller.js';
import { authenticate, optionalAuth } from '../middleware/auth.js';
import { requireSuperAdmin, requireOrgAdmin } from '../middleware/rbac.js';

const router = Router();

router.get('/', optionalAuth, getOrganizations);
router.get('/nearby', optionalAuth, getNearbyOrganizations);
router.get('/my', authenticate, requireOrgAdmin, getMyOrganization);
router.get('/:id', optionalAuth, getOrganizationById);
router.put('/:id', authenticate, updateOrganization);

// Super admin actions
router.patch('/:id/approve', authenticate, requireSuperAdmin, approveOrganization);
router.patch('/:id/reject', authenticate, requireSuperAdmin, rejectOrganization);
router.patch('/:id/suspend', authenticate, requireSuperAdmin, suspendOrganization);

export default router;
