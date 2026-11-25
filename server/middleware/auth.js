import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { errorResponse } from '../utils/apiResponse.js';
import { getJwtAccessSecret } from '../config/env.js';

export const authenticate = async (req, res, next) => {
  try {
    let token = null;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.smartq_access_token) {
      token = req.cookies.smartq_access_token;
    }

    if (!token) {
      return errorResponse(res, 401, 'Authentication required. Please log in.');
    }

    const decoded = jwt.verify(token, getJwtAccessSecret());

    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return errorResponse(res, 401, 'User associated with this token no longer exists.');
    }

    if (user.status === 'suspended') {
      return errorResponse(res, 403, 'Your account has been suspended. Please contact platform support.');
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return errorResponse(res, 401, 'Token expired', [{ code: 'TOKEN_EXPIRED' }]);
    }
    return errorResponse(res, 401, 'Invalid authentication token.');
  }
};

export const optionalAuth = async (req, res, next) => {
  try {
    let token = null;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.smartq_access_token) {
      token = req.cookies.smartq_access_token;
    }

    if (token) {
      const decoded = jwt.verify(token, getJwtAccessSecret());
      const user = await User.findById(decoded.id).select('-password');
      if (user && user.status !== 'suspended') {
        req.user = user;
      }
    }
    next();
  } catch {
    next();
  }
};
