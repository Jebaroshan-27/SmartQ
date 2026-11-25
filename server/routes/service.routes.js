import { Router } from 'express';
import {
  getCategories,
  createCategory,
  getServices,
  getServiceById,
  createService,
  updateService,
  deleteService,
} from '../controllers/service.controller.js';
import { authenticate, optionalAuth } from '../middleware/auth.js';
import { requireOrgAdmin } from '../middleware/rbac.js';

const router = Router();

// Category routes
router.get('/categories', optionalAuth, getCategories);
router.post('/categories', authenticate, requireOrgAdmin, createCategory);

// Service routes
router.get('/', optionalAuth, getServices);
router.get('/:id', optionalAuth, getServiceById);
router.post('/', authenticate, requireOrgAdmin, createService);
router.put('/:id', authenticate, requireOrgAdmin, updateService);
router.delete('/:id', authenticate, requireOrgAdmin, deleteService);

export default router;
