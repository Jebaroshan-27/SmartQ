import { Router } from 'express';
import {
  bookToken,
  getTokens,
  getTokenById,
  cancelToken,
} from '../controllers/token.controller.js';
import { authenticate, optionalAuth } from '../middleware/auth.js';

const router = Router();

router.post('/book', optionalAuth, bookToken);
router.get('/', optionalAuth, getTokens);
router.get('/:id', optionalAuth, getTokenById);
router.patch('/:id/cancel', optionalAuth, cancelToken);

export default router;
