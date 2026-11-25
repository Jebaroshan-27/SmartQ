import { Router } from 'express';
import {
  getAvailablePlans,
  getMySubscription,
  getMyTokenTransactions,
  getMyPaymentHistory,
  getMySubscriptionHistory,
  createPaymentOrder,
  verifyPayment,
  getAdminOverallStats,
  getAdminOrganizationsUsage,
  getAdminOrganizationDetails,
  configureEnterpriseQuota,
  setSubscriptionStatus,
  getAdminRevenueAnalytics,
  getAdminPlans,
  createSubscriptionPlan,
  updateSubscriptionPlan,
  deleteSubscriptionPlan,
} from '../controllers/subscription.controller.js';
import { authenticate } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';
import { ROLES } from '../config/constants.js';

const router = Router();

// Public / Authenticated: Available pricing plans & extra packages
router.get('/plans', getAvailablePlans);

// Organization Admin: Own subscription & token usage management
router.get(
  '/my-subscription',
  authenticate,
  requireRole(ROLES.ORG_ADMIN, ROLES.SUPER_ADMIN),
  getMySubscription
);

router.get(
  '/my-token-transactions',
  authenticate,
  requireRole(ROLES.ORG_ADMIN, ROLES.SUPER_ADMIN),
  getMyTokenTransactions
);

router.get(
  '/my-payment-history',
  authenticate,
  requireRole(ROLES.ORG_ADMIN, ROLES.SUPER_ADMIN),
  getMyPaymentHistory
);

router.get(
  '/my-subscription-history',
  authenticate,
  requireRole(ROLES.ORG_ADMIN, ROLES.SUPER_ADMIN),
  getMySubscriptionHistory
);

router.post(
  '/create-order',
  authenticate,
  requireRole(ROLES.ORG_ADMIN),
  createPaymentOrder
);

router.post(
  '/verify-payment',
  authenticate,
  requireRole(ROLES.ORG_ADMIN),
  verifyPayment
);

// Super Admin: Overall platform subscription & token monitoring
router.get(
  '/admin/stats',
  authenticate,
  requireRole(ROLES.SUPER_ADMIN),
  getAdminOverallStats
);

router.get(
  '/admin/organizations',
  authenticate,
  requireRole(ROLES.SUPER_ADMIN),
  getAdminOrganizationsUsage
);

router.get(
  '/admin/organization/:orgId',
  authenticate,
  requireRole(ROLES.SUPER_ADMIN),
  getAdminOrganizationDetails
);

router.patch(
  '/admin/organization/:orgId/enterprise',
  authenticate,
  requireRole(ROLES.SUPER_ADMIN),
  configureEnterpriseQuota
);

router.patch(
  '/admin/organization/:orgId/status',
  authenticate,
  requireRole(ROLES.SUPER_ADMIN),
  setSubscriptionStatus
);

router.get(
  '/admin/revenue',
  authenticate,
  requireRole(ROLES.SUPER_ADMIN),
  getAdminRevenueAnalytics
);

// Super Admin: Subscription Plan Management (MongoDB-backed)
router.get(
  '/admin/plans',
  authenticate,
  requireRole(ROLES.SUPER_ADMIN),
  getAdminPlans
);

router.post(
  '/admin/plans',
  authenticate,
  requireRole(ROLES.SUPER_ADMIN),
  createSubscriptionPlan
);

router.put(
  '/admin/plans/:planId',
  authenticate,
  requireRole(ROLES.SUPER_ADMIN),
  updateSubscriptionPlan
);

router.delete(
  '/admin/plans/:planId',
  authenticate,
  requireRole(ROLES.SUPER_ADMIN),
  deleteSubscriptionPlan
);

export default router;
