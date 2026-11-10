import express from 'express';
import {
  getMyContributions,
  getSectionContributions,
  getContributionById,
  updateDraftContent,
  submitForReview,
  getRevisionHistory
} from './contributionController.js';
import {
  approveContribution,
  requestChanges,
  rejectContribution,
  getReviewsForContribution
} from '../reviews/reviewController.js';
import { authenticate, requireRole } from '../../middleware/auth.js';
import { ROLES } from '../../../../shared/constants/roles.js';

const router = express.Router();

router.use(authenticate);

// Current user contributions
router.get('/my', getMyContributions);

// Section-scoped contributions
router.get('/sections/:sectionId/contributions', getSectionContributions);

// Contribution-scoped endpoints
router.get('/:id', getContributionById);
router.patch('/:id', updateDraftContent);
router.post('/:id/submit', submitForReview);
router.get('/:id/revisions', getRevisionHistory);

// Admin review actions
router.post('/:id/approve', requireRole(ROLES.ADMIN), approveContribution);
router.post('/:id/request-changes', requireRole(ROLES.ADMIN), requestChanges);
router.post('/:id/reject', requireRole(ROLES.ADMIN), rejectContribution);
router.get('/:id/reviews', getReviewsForContribution);

export default router;
