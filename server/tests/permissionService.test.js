import { describe, it, expect } from 'vitest';
import {
  canReadContribution,
  canCreateChapter,
  canCreateSection,
  canEditContribution,
  canSubmitContribution,
  canReviewContribution,
  canPublish,
  isActiveUser,
  isAdmin
} from '../src/modules/auth/permissionService.js';
import { ROLES, ACCOUNT_STATUS } from '../../shared/constants/roles.js';
import { WORKFLOW_STATUS } from '../../shared/constants/workflow.js';

describe('Common Collaboration Permission Service', () => {
  const adminUser = {
    _id: '507f1f77bcf86cd799439011',
    role: ROLES.ADMIN,
    accountStatus: ACCOUNT_STATUS.ACTIVE
  };

  const activeVolunteer1 = {
    _id: '507f1f77bcf86cd799439012',
    role: ROLES.VOLUNTEER,
    accountStatus: ACCOUNT_STATUS.ACTIVE
  };

  const activeVolunteer2 = {
    _id: '507f1f77bcf86cd799439013',
    role: ROLES.VOLUNTEER,
    accountStatus: ACCOUNT_STATUS.ACTIVE
  };

  const suspendedVolunteer = {
    _id: '507f1f77bcf86cd799439014',
    role: ROLES.VOLUNTEER,
    accountStatus: ACCOUNT_STATUS.SUSPENDED
  };

  const pendingVolunteer = {
    _id: '507f1f77bcf86cd799439015',
    role: ROLES.VOLUNTEER,
    accountStatus: ACCOUNT_STATUS.PENDING
  };

  describe('Common Collaboration Reading Rights', () => {
    const approvedContribution = {
      _id: '607f1f77bcf86cd799439021',
      workflowStatus: WORKFLOW_STATUS.APPROVED,
      currentApprovedRevision: '707f1f77bcf86cd799439031'
    };

    const draftContribution = {
      _id: '607f1f77bcf86cd799439022',
      authorId: activeVolunteer1._id,
      workflowStatus: WORKFLOW_STATUS.DRAFT,
      currentApprovedRevision: null
    };

    it('allows all active registered volunteers to read approved content', () => {
      expect(canReadContribution(activeVolunteer1, approvedContribution)).toBe(true);
      expect(canReadContribution(activeVolunteer2, approvedContribution)).toBe(true);
      expect(canReadContribution(adminUser, approvedContribution)).toBe(true);
    });

    it('allows active registered volunteers to browse collaborative drafts without assignments', () => {
      expect(canReadContribution(activeVolunteer1, draftContribution)).toBe(true);
      expect(canReadContribution(activeVolunteer2, draftContribution)).toBe(true);
      expect(canReadContribution(adminUser, draftContribution)).toBe(true);
    });

    it('DENIES suspended or pending users from reading any content', () => {
      expect(canReadContribution(suspendedVolunteer, approvedContribution)).toBe(false);
      expect(canReadContribution(suspendedVolunteer, draftContribution)).toBe(false);
      expect(canReadContribution(pendingVolunteer, draftContribution)).toBe(false);
    });
  });

  describe('Common Collaboration Creation Rights', () => {
    it('allows any active registered volunteer or admin to create chapters', () => {
      expect(canCreateChapter(activeVolunteer1)).toBe(true);
      expect(canCreateChapter(activeVolunteer2)).toBe(true);
      expect(canCreateChapter(adminUser)).toBe(true);
    });

    it('DENIES suspended users from creating chapters', () => {
      expect(canCreateChapter(suspendedVolunteer)).toBe(false);
      expect(canCreateChapter(pendingVolunteer)).toBe(false);
    });

    it('allows any active registered volunteer or admin to create sections', () => {
      expect(canCreateSection(activeVolunteer1)).toBe(true);
      expect(canCreateSection(activeVolunteer2)).toBe(true);
      expect(canCreateSection(adminUser)).toBe(true);
    });

    it('DENIES suspended users from creating sections', () => {
      expect(canCreateSection(suspendedVolunteer)).toBe(false);
    });
  });

  describe('Common Collaboration Editing Rights', () => {
    const draftContribution = {
      _id: '607f1f77bcf86cd799439022',
      authorId: activeVolunteer1._id,
      workflowStatus: WORKFLOW_STATUS.DRAFT
    };

    const submittedContribution = {
      _id: '607f1f77bcf86cd799439023',
      authorId: activeVolunteer1._id,
      workflowStatus: WORKFLOW_STATUS.SUBMITTED
    };

    const inReviewContribution = {
      _id: '607f1f77bcf86cd799439024',
      authorId: activeVolunteer1._id,
      workflowStatus: WORKFLOW_STATUS.IN_REVIEW
    };

    it('allows ANY active registered volunteer to edit drafts without assignments', () => {
      expect(canEditContribution(activeVolunteer1, draftContribution)).toBe(true);
      expect(canEditContribution(activeVolunteer2, draftContribution)).toBe(true);
      expect(canEditContribution(adminUser, draftContribution)).toBe(true);
    });

    it('DENIES suspended users from editing drafts', () => {
      expect(canEditContribution(suspendedVolunteer, draftContribution)).toBe(false);
    });

    it('DENIES editing when content is locked under review (submitted or in_review)', () => {
      expect(canEditContribution(activeVolunteer1, submittedContribution)).toBe(false);
      expect(canEditContribution(activeVolunteer2, submittedContribution)).toBe(false);
      expect(canEditContribution(adminUser, submittedContribution)).toBe(false);
      expect(canEditContribution(activeVolunteer1, inReviewContribution)).toBe(false);
    });
  });

  describe('Submission Rights', () => {
    const draftContribution = {
      _id: '607f1f77bcf86cd799439022',
      workflowStatus: WORKFLOW_STATUS.DRAFT
    };

    const changesRequestedContribution = {
      _id: '607f1f77bcf86cd799439025',
      workflowStatus: WORKFLOW_STATUS.CHANGES_REQUESTED
    };

    const approvedContribution = {
      _id: '607f1f77bcf86cd799439026',
      workflowStatus: WORKFLOW_STATUS.APPROVED
    };

    it('allows active volunteers to submit drafts and revised contributions for review', () => {
      expect(canSubmitContribution(activeVolunteer1, draftContribution)).toBe(true);
      expect(canSubmitContribution(activeVolunteer2, changesRequestedContribution)).toBe(true);
      expect(canSubmitContribution(adminUser, draftContribution)).toBe(true);
    });

    it('DENIES suspended users from submitting contributions', () => {
      expect(canSubmitContribution(suspendedVolunteer, draftContribution)).toBe(false);
    });

    it('DENIES submitting already approved content without a new draft', () => {
      expect(canSubmitContribution(activeVolunteer1, approvedContribution)).toBe(false);
    });
  });

  describe('Non-Negotiable Admin Invariants', () => {
    it('CANNOT allow volunteers to review, approve, or reject content (denied case)', () => {
      expect(canReviewContribution(activeVolunteer1)).toBe(false);
      expect(canReviewContribution(activeVolunteer2)).toBe(false);
    });

    it('CANNOT allow volunteers to publish official editions (denied case)', () => {
      expect(canPublish(activeVolunteer1)).toBe(false);
      expect(canPublish(activeVolunteer2)).toBe(false);
    });

    it('allows only active administrators to review and publish', () => {
      expect(canReviewContribution(adminUser)).toBe(true);
      expect(canPublish(adminUser)).toBe(true);
    });
  });
});
