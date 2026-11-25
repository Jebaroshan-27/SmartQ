import api from './api';

export const subscriptionService = {
  // Public / Shared
  getAvailablePlans: () => api.get('/subscriptions/plans'),

  // Organization Admin
  getMySubscription: () => api.get('/subscriptions/my-subscription'),
  getMyTokenTransactions: (params) =>
    api.get('/subscriptions/my-token-transactions', { params }),
  getMyPaymentHistory: () => api.get('/subscriptions/my-payment-history'),
  getMySubscriptionHistory: () => api.get('/subscriptions/my-subscription-history'),
  createPaymentOrder: (payload) => api.post('/subscriptions/create-order', payload),
  verifyPayment: (payload) => api.post('/subscriptions/verify-payment', payload),

  // Super Admin
  getAdminOverallStats: () => api.get('/subscriptions/admin/stats'),
  getAdminOrganizationsUsage: (params) =>
    api.get('/subscriptions/admin/organizations', { params }),
  getAdminOrganizationDetails: (orgId) =>
    api.get(`/subscriptions/admin/organization/${orgId}`),
  configureEnterpriseQuota: (orgId, payload) =>
    api.patch(`/subscriptions/admin/organization/${orgId}/enterprise`, payload),
  setSubscriptionStatus: (orgId, payload) =>
    api.patch(`/subscriptions/admin/organization/${orgId}/status`, payload),
  getAdminRevenueAnalytics: () => api.get('/subscriptions/admin/revenue'),
  getAdminPlans: () => api.get('/subscriptions/admin/plans'),
  createPlan: (payload) => api.post('/subscriptions/admin/plans', payload),
  updatePlan: (planId, payload) =>
    api.put(`/subscriptions/admin/plans/${planId}`, payload),
  deletePlan: (planId) => api.delete(`/subscriptions/admin/plans/${planId}`),
};

export default subscriptionService;
