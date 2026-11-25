export const USER_ROLES = {
  CUSTOMER: 'customer',
  STAFF: 'staff',
  ORG_ADMIN: 'org_admin',
  SUPER_ADMIN: 'super_admin',
};

export const ROLES = USER_ROLES;

export const ORG_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  SUSPENDED: 'suspended',
};

export const TOKEN_STATUS = {
  BOOKED: 'booked',
  WAITING: 'waiting',
  CALLED: 'called',
  SERVING: 'serving',
  COMPLETED: 'completed',
  SKIPPED: 'skipped',
  CANCELLED: 'cancelled',
  NO_SHOW: 'no_show',
};

export const COUNTER_STATUS = {
  OPEN: 'open',
  SERVING: 'serving',
  PAUSED: 'paused',
  CLOSED: 'closed',
};

export const SUPPORT_STATUS = {
  OPEN: 'open',
  IN_PROGRESS: 'in_progress',
  RESOLVED: 'resolved',
  CLOSED: 'closed',
};
