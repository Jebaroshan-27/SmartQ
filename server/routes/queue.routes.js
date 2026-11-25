import { Router } from 'express';
import {
  getLiveQueue,
  callNext,
  recallToken,
  startServing,
  completeToken,
  markNoShow,
} from '../controllers/queue.controller.js';
import { authenticate, optionalAuth } from '../middleware/auth.js';
import { requireStaff } from '../middleware/rbac.js';

const router = Router();

router.get('/live/:branchId', optionalAuth, getLiveQueue);
router.post('/call-next', authenticate, requireStaff, callNext);
router.post('/recall/:tokenId', authenticate, requireStaff, recallToken);
router.post('/start-serving/:tokenId', authenticate, requireStaff, startServing);
router.post('/complete/:tokenId', authenticate, requireStaff, completeToken);
router.post('/no-show/:tokenId', authenticate, requireStaff, markNoShow);

export default router;
