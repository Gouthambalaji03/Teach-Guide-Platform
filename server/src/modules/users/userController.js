import { User } from './userModel.js';
import { AppError } from '../../middleware/errorHandler.js';
import { ROLES, ACCOUNT_STATUS } from '../../../../shared/constants/roles.js';
import { logAuditEvent } from '../audit/auditService.js';

export async function getUsers(req, res, next) {
  try {
    const filter = {};
    if (req.query.role) filter.role = req.query.role;
    if (req.query.accountStatus) filter.accountStatus = req.query.accountStatus;

    const page = parseInt(req.query.page, 10);
    const limit = parseInt(req.query.limit, 10);

    let query = User.find(filter)
      .select('-passwordHash')
      .sort({ createdAt: -1 });

    if (page && limit) {
      const skip = (page - 1) * limit;
      const total = await User.countDocuments(filter);
      const users = await query.skip(skip).limit(limit);
      return res.status(200).json({ users, total, page, limit });
    }

    const users = await query;
    res.status(200).json({ users });
  } catch (error) {
    next(error);
  }
}

export async function getUserById(req, res, next) {
  try {
    const user = await User.findById(req.params.id).select('-passwordHash');
    if (!user) {
      throw new AppError('USER_NOT_FOUND', 'User not found.', 404);
    }
    res.status(200).json({ user });
  } catch (error) {
    next(error);
  }
}

export async function updateUserStatus(req, res, next) {
  try {
    const { status } = req.body;
    const ADMIN_SETTABLE_STATUSES = [ACCOUNT_STATUS.ACTIVE, ACCOUNT_STATUS.SUSPENDED];
    if (!status || !ADMIN_SETTABLE_STATUSES.includes(status)) {
      throw new AppError('VALIDATION_ERROR', `Valid accountStatus is required (${ADMIN_SETTABLE_STATUSES.join(', ')}).`, 400);
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      throw new AppError('USER_NOT_FOUND', 'User not found.', 404);
    }

    // Safety: prevent admin from suspending themselves
    if (String(user._id) === String(req.user._id) && status === ACCOUNT_STATUS.SUSPENDED) {
      throw new AppError('INVALID_OPERATION', 'Administrators cannot suspend their own account.', 400);
    }

    user.accountStatus = status;
    await user.save();

    await logAuditEvent({
      action: 'USER_STATUS_UPDATED',
      entityType: 'User',
      entityId: user._id,
      performedBy: req.user._id,
      details: { newStatus: status }
    });

    res.status(200).json({
      message: `User account status updated to ${status}.`,
      user: user.toJSON()
    });
  } catch (error) {
    next(error);
  }
}

export async function updateUserRole(req, res, next) {
  try {
    const { role } = req.body;
    if (!role || !Object.values(ROLES).includes(role)) {
      throw new AppError('VALIDATION_ERROR', `Valid role is required (${Object.values(ROLES).join(', ')}).`, 400);
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      throw new AppError('USER_NOT_FOUND', 'User not found.', 404);
    }

    // Safety: prevent admin from demoting themselves if they are the only admin
    if (String(user._id) === String(req.user._id) && role !== ROLES.ADMIN) {
      const adminCount = await User.countDocuments({ role: ROLES.ADMIN, accountStatus: ACCOUNT_STATUS.ACTIVE });
      if (adminCount <= 1) {
        throw new AppError('INVALID_OPERATION', 'Cannot demote the last remaining administrator.', 400);
      }
    }

    user.role = role;
    await user.save();

    await logAuditEvent({
      action: 'USER_ROLE_UPDATED',
      entityType: 'User',
      entityId: user._id,
      performedBy: req.user._id,
      details: { newRole: role }
    });

    res.status(200).json({
      message: `User role updated to ${role}.`,
      user: user.toJSON()
    });
  } catch (error) {
    next(error);
  }
}
