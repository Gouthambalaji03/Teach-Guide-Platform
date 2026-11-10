import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { User } from '../modules/users/userModel.js';
import { AppError } from './errorHandler.js';
import { ACCOUNT_STATUS, ROLES } from '../../../shared/constants/roles.js';

export async function authenticate(req, res, next) {
  try {
    let token = null;

    const authHeader = req.header('Authorization');
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7).trim();
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (!token) {
      throw new AppError('AUTH_REQUIRED', 'Authentication required to access this resource.', 401);
    }

    let decoded;
    try {
      decoded = jwt.verify(token, config.jwtSecret);
    } catch (err) {
      throw new AppError('INVALID_TOKEN', 'Invalid or expired authentication token.', 401);
    }

    const user = await User.findById(decoded.userId);
    if (!user) {
      throw new AppError('USER_NOT_FOUND', 'The user account no longer exists.', 401);
    }

    if (user.accountStatus === ACCOUNT_STATUS.SUSPENDED) {
      throw new AppError('ACCOUNT_SUSPENDED', 'Your account has been suspended. Please contact an administrator.', 403);
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('AUTH_REQUIRED', 'Authentication required.', 401));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('FORBIDDEN', 'You do not have permission to perform this action.', 403));
    }

    next();
  };
}

export function requireActive(req, res, next) {
  if (!req.user) {
    return next(new AppError('AUTH_REQUIRED', 'Authentication required.', 401));
  }

  if (req.user.accountStatus !== ACCOUNT_STATUS.ACTIVE) {
    return next(new AppError('ACCOUNT_INACTIVE', 'Account is pending activation.', 403));
  }

  next();
}
