import { errorResponse } from '../utils/apiResponse.js';
import { ROLES } from '../config/constants.js';

export const requireRole = (...allowedRoles) => {
  const roles = allowedRoles.flat();
  return (req, res, next) => {
    if (!req.user) {
      return errorResponse(res, 401, 'Authentication required.');
    }

    if (!roles.includes(req.user.role)) {
      return errorResponse(
        res,
        403,
        `Access denied. Requires one of roles: ${roles.join(', ')}.`
      );
    }

    next();
  };
};

export const requireSuperAdmin = requireRole(ROLES.SUPER_ADMIN);

export const requireOrgAdmin = requireRole(ROLES.ORG_ADMIN, ROLES.SUPER_ADMIN);

export const requireStaff = requireRole(ROLES.STAFF, ROLES.ORG_ADMIN, ROLES.SUPER_ADMIN);

export const requireTenantAccess = (paramKey = 'organizationId') => {
  return (req, res, next) => {
    if (!req.user) {
      return errorResponse(res, 401, 'Authentication required.');
    }

    // Super admin has global tenant access
    if (req.user.role === ROLES.SUPER_ADMIN) {
      return next();
    }

    const targetOrgId = req.params[paramKey] || req.body[paramKey] || req.query[paramKey];

    if (!targetOrgId) {
      return next();
    }

    const userOrgId = req.user.organizationId ? req.user.organizationId.toString() : null;

    if (!userOrgId || userOrgId !== targetOrgId.toString()) {
      return errorResponse(res, 403, 'Access denied. You can only access resources in your organization.');
    }

    next();
  };
};
