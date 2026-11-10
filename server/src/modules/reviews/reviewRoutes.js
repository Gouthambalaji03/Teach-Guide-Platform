import express from 'express';
import {
  getReviewQueue,
  markInReview,
  approveContribution,
  requestChanges,
  rejectContribution,
  getReviewsForContribution
} from './reviewController.js';
import { authenticate, requireRole } from '../../middleware/auth.js';
import { ROLES } from '../../../../shared/constants/roles.js';

const router = express.Router();

router.use(authenticate);

// Admin-only queue
router.get('/queue', requireRole(ROLES.ADMIN), getReviewQueue);

// Specific review actions
router.post('/:id/in-review', requireRole(ROLES.ADMIN), markInReview);
router.post('/:id/approve', requireRole(ROLES.ADMIN), approveContribution);
router.post('/:id/request-changes', requireRole(ROLES.ADMIN), requestChanges);
router.post('/:id/reject', requireRole(ROLES.ADMIN), rejectContribution);

// Read review history (volunteers and admins)
router.get('/:id/history', getReviewsForContribution);

export default router;
