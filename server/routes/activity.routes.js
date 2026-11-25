import { Router } from 'express';
import { getActivityLogs } from '../controllers/activity.controller.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.get('/', authenticate, getActivityLogs);

export default router;
