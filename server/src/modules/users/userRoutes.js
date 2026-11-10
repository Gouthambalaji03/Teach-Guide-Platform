import express from 'express';
import { getUsers, getUserById, updateUserStatus, updateUserRole } from './userController.js';
import { authenticate, requireRole } from '../../middleware/auth.js';
import { ROLES } from '../../../../shared/constants/roles.js';

const router = express.Router();

router.use(authenticate);

// Admin-only user management
router.get('/', requireRole(ROLES.ADMIN), getUsers);
router.get('/:id', requireRole(ROLES.ADMIN), getUserById);
router.patch('/:id/status', requireRole(ROLES.ADMIN), updateUserStatus);
router.patch('/:id/role', requireRole(ROLES.ADMIN), updateUserRole);

export default router;
