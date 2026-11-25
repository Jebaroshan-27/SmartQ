import { Router } from 'express';
import { importLocalStorageData } from '../controllers/migration.controller.js';
import { authenticate } from '../middleware/auth.js';
import { requireSuperAdmin } from '../middleware/rbac.js';

const router = Router();

// Protected endpoint for importing legacy LocalStorage data into MongoDB Atlas (Super Admin only)
router.post('/import', authenticate, requireSuperAdmin, importLocalStorageData);

export default router;
