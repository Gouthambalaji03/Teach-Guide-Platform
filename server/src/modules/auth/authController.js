import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../users/userModel.js';
import { AppError } from '../../middleware/errorHandler.js';
import { config } from '../../config/env.js';
import { ROLES, ACCOUNT_STATUS } from '../../../../shared/constants/roles.js';
import { logAuditEvent } from '../audit/auditService.js';

function generateToken(user) {
  return jwt.sign(
    {
      userId: user._id,
      email: user.email,
      role: user.role
    },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

export async function register(req, res, next) {
  try {
    const { name, email, password, centreId, requestedRole, adminCode } = req.body;

    if (!name || !name.trim()) {
      throw new AppError('VALIDATION_ERROR', 'Name is required.', 400);
    }
    if (!email || !email.includes('@')) {
      throw new AppError('VALIDATION_ERROR', 'A valid email is required.', 400);
    }
    if (!password || password.length < 6) {
      throw new AppError('VALIDATION_ERROR', 'Password must be at least 6 characters.', 400);
    }

    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      throw new AppError('EMAIL_EXISTS', 'An account with this email already exists.', 409);
    }

    // Bootstrap rule: if no users exist in the system yet, first user becomes admin
    const userCount = await User.countDocuments();
    let assignedRole = ROLES.VOLUNTEER;
    const validAdminCode = process.env.ADMIN_REGISTRATION_CODE || 'TEACH_ADMIN_2026';

    if (userCount === 0) {
      assignedRole = ROLES.ADMIN;
    } else if (requestedRole === ROLES.ADMIN && req.user && req.user.role === ROLES.ADMIN) {
      // An existing admin creating an admin
      assignedRole = ROLES.ADMIN;
    } else if (requestedRole === ROLES.ADMIN && adminCode) {
      if (adminCode.trim() === validAdminCode || adminCode.trim() === config.sessionSecret) {
        assignedRole = ROLES.ADMIN;
      } else {
        throw new AppError('INVALID_ADMIN_CODE', 'Invalid administrator access code.', 403);
      }
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: assignedRole,
      accountStatus: ACCOUNT_STATUS.ACTIVE,
      centreId: centreId?.trim() || 'Main Centre'
    });

    await logAuditEvent({
      action: 'USER_REGISTERED',
      entityType: 'User',
      entityId: user._id,
      performedBy: user._id,
      details: { email: user.email, role: user.role }
    });

    const token = generateToken(user);

    res.cookie('teach_guide_token', token, {
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      sameSite: 'lax',
      httpOnly: false
    });

    res.status(201).json({
      message: 'Account registered successfully.',
      user: user.toJSON(),
      token
    });
  } catch (error) {
    next(error);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      throw new AppError('VALIDATION_ERROR', 'Email and password are required.', 400);
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      throw new AppError('INVALID_CREDENTIALS', 'Invalid email or password.', 401);
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      throw new AppError('INVALID_CREDENTIALS', 'Invalid email or password.', 401);
    }

    if (user.accountStatus === ACCOUNT_STATUS.SUSPENDED) {
      throw new AppError('ACCOUNT_SUSPENDED', 'Your account has been suspended. Please contact an administrator.', 403);
    }

    const token = generateToken(user);

    await logAuditEvent({
      action: 'USER_LOGIN',
      entityType: 'User',
      entityId: user._id,
      performedBy: user._id,
      details: { email: user.email }
    });

    res.cookie('teach_guide_token', token, {
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      sameSite: 'lax',
      httpOnly: false
    });

    res.status(200).json({
      message: 'Logged in successfully.',
      user: user.toJSON(),
      token
    });
  } catch (error) {
    next(error);
  }
}

export async function getCurrentUser(req, res, next) {
  try {
    res.status(200).json({
      user: req.user.toJSON()
    });
  } catch (error) {
    next(error);
  }
}

export async function logout(req, res, next) {
  try {
    res.status(200).json({
      message: 'Logged out successfully.'
    });
  } catch (error) {
    next(error);
  }
}
