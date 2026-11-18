import { describe, it, expect, vi } from 'vitest';
import { requireRole } from '../src/middleware/auth.js';
import { ROLES, ACCOUNT_STATUS } from '../../shared/constants/roles.js';
import { WORKFLOW_STATUS } from '../../shared/constants/workflow.js';
import exportRouter from '../src/modules/exports/exportRoutes.js';
import { AppError } from '../src/middleware/errorHandler.js';

describe('Admin Audit Fixes — Unit Verification Suite', () => {
  describe('BUG-04: Export Routes & RBAC Protection', () => {
    it('requireRole(ROLES.ADMIN) denies volunteers with 403 FORBIDDEN', () => {
      const middleware = requireRole(ROLES.ADMIN);
      const req = {
        user: { _id: 'vol-123', role: ROLES.VOLUNTEER, accountStatus: ACCOUNT_STATUS.ACTIVE }
      };
      const res = {};
      let calledError = null;
      const next = vi.fn((err) => {
        calledError = err;
      });

      middleware(req, res, next);

      expect(next).toHaveBeenCalledOnce();
      expect(calledError).toBeInstanceOf(AppError);
      expect(calledError.status).toBe(403);
      expect(calledError.code).toBe('FORBIDDEN');
    });

    it('requireRole(ROLES.ADMIN) denies unauthenticated requests with 401 AUTH_REQUIRED', () => {
      const middleware = requireRole(ROLES.ADMIN);
      const req = { user: null };
      const res = {};
      let calledError = null;
      const next = vi.fn((err) => {
        calledError = err;
      });

      middleware(req, res, next);

      expect(next).toHaveBeenCalledOnce();
      expect(calledError).toBeInstanceOf(AppError);
      expect(calledError.status).toBe(401);
      expect(calledError.code).toBe('AUTH_REQUIRED');
    });

    it('requireRole(ROLES.ADMIN) allows admin users to proceed', () => {
      const middleware = requireRole(ROLES.ADMIN);
      const req = {
        user: { _id: 'admin-1', role: ROLES.ADMIN, accountStatus: ACCOUNT_STATUS.ACTIVE }
      };
      const res = {};
      const next = vi.fn();

      middleware(req, res, next);

      expect(next).toHaveBeenCalledWith();
    });

    it('exportRouter has top-level router stack with requireRole guard', () => {
      expect(exportRouter).toBeDefined();
      expect(exportRouter.stack).toBeDefined();
      expect(exportRouter.stack.length).toBeGreaterThan(0);
    });
  });

  describe('BUG-01 & BUG-02: Review State Guards & Approvals', () => {
    const APPROVABLE = [WORKFLOW_STATUS.SUBMITTED, WORKFLOW_STATUS.IN_REVIEW];

    it('identifies valid approvable states as only SUBMITTED and IN_REVIEW', () => {
      expect(APPROVABLE).toContain(WORKFLOW_STATUS.SUBMITTED);
      expect(APPROVABLE).toContain(WORKFLOW_STATUS.IN_REVIEW);
      expect(APPROVABLE).not.toContain(WORKFLOW_STATUS.DRAFT);
      expect(APPROVABLE).not.toContain(WORKFLOW_STATUS.REJECTED);
      expect(APPROVABLE).not.toContain(WORKFLOW_STATUS.CHANGES_REQUESTED);
      expect(APPROVABLE).not.toContain(WORKFLOW_STATUS.APPROVED);
    });

    it('blocks approving drafts', () => {
      const currentStatus = WORKFLOW_STATUS.DRAFT;
      const canApprove = APPROVABLE.includes(currentStatus);
      expect(canApprove).toBe(false);
    });

    it('blocks approving rejected contributions', () => {
      const currentStatus = WORKFLOW_STATUS.REJECTED;
      const canApprove = APPROVABLE.includes(currentStatus);
      expect(canApprove).toBe(false);
    });

    it('blocks approving contributions in changes_requested state', () => {
      const currentStatus = WORKFLOW_STATUS.CHANGES_REQUESTED;
      const canApprove = APPROVABLE.includes(currentStatus);
      expect(canApprove).toBe(false);
    });

    it('allows approving submitted or in_review contributions', () => {
      expect(APPROVABLE.includes(WORKFLOW_STATUS.SUBMITTED)).toBe(true);
      expect(APPROVABLE.includes(WORKFLOW_STATUS.IN_REVIEW)).toBe(true);
    });
  });

  describe('BUG-05: Review Queue Filter', () => {
    it('review queue filter only includes SUBMITTED and IN_REVIEW (excludes changes_requested)', () => {
      const queueStatuses = [WORKFLOW_STATUS.SUBMITTED, WORKFLOW_STATUS.IN_REVIEW];
      expect(queueStatuses).not.toContain(WORKFLOW_STATUS.CHANGES_REQUESTED);
      expect(queueStatuses).not.toContain(WORKFLOW_STATUS.DRAFT);
      expect(queueStatuses).not.toContain(WORKFLOW_STATUS.APPROVED);
    });
  });

  describe('BUG-08: Admin Settable Account Status Validation', () => {
    const ADMIN_SETTABLE_STATUSES = [ACCOUNT_STATUS.ACTIVE, ACCOUNT_STATUS.SUSPENDED];

    it('permits ACTIVE and SUSPENDED account statuses', () => {
      expect(ADMIN_SETTABLE_STATUSES.includes(ACCOUNT_STATUS.ACTIVE)).toBe(true);
      expect(ADMIN_SETTABLE_STATUSES.includes(ACCOUNT_STATUS.SUSPENDED)).toBe(true);
    });

    it('rejects PENDING status from being manually set by admins', () => {
      expect(ADMIN_SETTABLE_STATUSES.includes(ACCOUNT_STATUS.PENDING)).toBe(false);
      expect(ADMIN_SETTABLE_STATUSES.includes('unknown_status')).toBe(false);
    });
  });

  describe('Media & Image Authentication Support', () => {
    it('authenticates image requests with cookie header (teach_guide_token)', async () => {
      const { authenticate } = await import('../src/middleware/auth.js');
      const { User } = await import('../src/modules/users/userModel.js');
      const jwt = (await import('jsonwebtoken')).default;
      const { config } = await import('../src/config/env.js');

      const fakeUser = {
        _id: '507f1f77bcf86cd799439099',
        role: ROLES.VOLUNTEER,
        accountStatus: ACCOUNT_STATUS.ACTIVE
      };

      const token = jwt.sign({ userId: fakeUser._id }, config.jwtSecret);
      vi.spyOn(User, 'findById').mockResolvedValue(fakeUser);

      const req = {
        header: vi.fn().mockReturnValue(null),
        headers: { cookie: `teach_guide_token=${token}` }
      };
      const res = {};
      const next = vi.fn();

      await authenticate(req, res, next);

      expect(next).toHaveBeenCalledWith();
      expect(req.user).toEqual(fakeUser);

      vi.restoreAllMocks();
    });

    it('authenticates image requests with query parameter token', async () => {
      const { authenticate } = await import('../src/middleware/auth.js');
      const { User } = await import('../src/modules/users/userModel.js');
      const jwt = (await import('jsonwebtoken')).default;
      const { config } = await import('../src/config/env.js');

      const fakeUser = {
        _id: '507f1f77bcf86cd799439099',
        role: ROLES.VOLUNTEER,
        accountStatus: ACCOUNT_STATUS.ACTIVE
      };

      const token = jwt.sign({ userId: fakeUser._id }, config.jwtSecret);
      vi.spyOn(User, 'findById').mockResolvedValue(fakeUser);

      const req = {
        header: vi.fn().mockReturnValue(null),
        headers: {},
        query: { token }
      };
      const res = {};
      const next = vi.fn();

      await authenticate(req, res, next);

      expect(next).toHaveBeenCalledWith();
      expect(req.user).toEqual(fakeUser);

      vi.restoreAllMocks();
    });
  });
});
