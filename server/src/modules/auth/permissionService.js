import { ROLES, ACCOUNT_STATUS } from '../../../../shared/constants/roles.js';
import { WORKFLOW_STATUS } from '../../../../shared/constants/workflow.js';

/**
 * Checks if user is an active registered user (not suspended or pending)
 */
export function isActiveUser(user) {
  if (!user || !user._id) return false;
  return user.accountStatus === ACCOUNT_STATUS.ACTIVE;
}

/**
 * Checks if user is an active admin
 */
export function isAdmin(user) {
  return isActiveUser(user) && user.role === ROLES.ADMIN;
}

/**
 * Rule: Common Collaboration Reading Permissions
 * - Active registered volunteers and admins can read approved content across the guide.
 * - Active volunteers can browse collaborative drafts.
 * - Suspended users cannot read any content.
 */
export function canReadContribution(user, contribution) {
  if (!isActiveUser(user)) return false;
  if (user.role === ROLES.ADMIN) return true;
  if (!contribution) return false;

  // Approved content is universally readable by all active registered volunteers
  if (contribution.workflowStatus === WORKFLOW_STATUS.APPROVED || contribution.currentApprovedRevision) {
    return true;
  }

  // Common collaboration: Active volunteers can view working drafts and submitted content
  return true;
}

/**
 * Rule: Common Collaboration Chapter Creation
 * - Any active registered volunteer or admin can create chapters.
 * - Suspended users cannot create chapters.
 */
export function canCreateChapter(user) {
  return isActiveUser(user);
}

/**
 * Rule: Common Collaboration Section Creation
 * - Any active registered volunteer or admin can create sections within chapters.
 * - Suspended users cannot create sections.
 */
export function canCreateSection(user) {
  return isActiveUser(user);
}

/**
 * Rule: Common Collaboration Editing Permissions
 * - Every registered, active volunteer can edit chapters and sections.
 * - Volunteers do NOT need chapter assignments or section assignments.
 * - Writes are rejected if the content is frozen under review (submitted or in_review).
 * - Suspended users cannot edit content.
 */
export function canEditContribution(user, contribution) {
  if (!isActiveUser(user)) return false;
  if (!contribution) return false;

  // Invariant: Content locked under review cannot be mutated until review completes or changes requested
  if (
    contribution.workflowStatus === WORKFLOW_STATUS.SUBMITTED ||
    contribution.workflowStatus === WORKFLOW_STATUS.IN_REVIEW
  ) {
    return false;
  }

  // Common collaboration: All active volunteers and admins can contribute to drafts
  return true;
}

/**
 * Rule: Submission for Admin Review
 * - Any active registered volunteer or admin can submit a draft for review.
 * - Permitted states: draft, changes_requested, rejected.
 * - Suspended users cannot submit.
 */
export function canSubmitContribution(user, contribution) {
  if (!isActiveUser(user) || !contribution) return false;

  const submittableStatuses = [
    WORKFLOW_STATUS.DRAFT,
    WORKFLOW_STATUS.CHANGES_REQUESTED,
    WORKFLOW_STATUS.REJECTED
  ];

  if (!submittableStatuses.includes(contribution.workflowStatus)) {
    return false;
  }

  return true;
}

/**
 * Rule: Admin Review Authority (Non-negotiable invariant)
 * - ONLY active administrators can review, approve, request changes, or reject.
 * - Volunteers CANNOT approve or reject content.
 */
export function canReviewContribution(user) {
  return isAdmin(user);
}

/**
 * Rule: Official Publishing & Export Authority (Non-negotiable invariant)
 * - ONLY active administrators can generate official guidebook publications.
 * - Volunteers CANNOT publish official editions.
 */
export function canPublish(user) {
  return isAdmin(user);
}
