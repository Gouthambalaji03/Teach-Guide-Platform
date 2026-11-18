import { Contribution } from '../contributions/contributionModel.js';
import { Revision } from '../revisions/revisionModel.js';
import { Review } from './reviewModel.js';
import { Section } from '../sections/sectionModel.js';
import { Chapter } from '../chapters/chapterModel.js';
import { AppError } from '../../middleware/errorHandler.js';
import { canReviewContribution } from '../auth/permissionService.js';
import { WORKFLOW_STATUS } from '../../../../shared/constants/workflow.js';
import { logAuditEvent } from '../audit/auditService.js';

export async function getReviewQueue(req, res, next) {
  try {
    if (!canReviewContribution(req.user)) {
      throw new AppError('FORBIDDEN', 'Only administrators can access the review queue.', 403);
    }

    const filter = {
      workflowStatus: {
        $in: [WORKFLOW_STATUS.SUBMITTED, WORKFLOW_STATUS.IN_REVIEW]
      }
    };

    const contributions = await Contribution.find(filter)
      .populate('authorId', 'name email role centreId')
      .populate('currentDraftRevision')
      .populate('currentApprovedRevision')
      .populate({
        path: 'sectionId',
        populate: {
          path: 'chapterId',
          populate: {
            path: 'subjectId',
            select: 'name grade'
          }
        }
      })
      .sort({ updatedAt: -1 });

    const queueItems = contributions.map((c) => {
      const cObj = c.toObject();
      const section = cObj.sectionId;
      const chapter = section?.chapterId || null;
      return {
        ...cObj,
        section,
        chapter
      };
    });

    res.status(200).json({ queue: queueItems });
  } catch (error) {
    next(error);
  }
}

export async function markInReview(req, res, next) {
  try {
    if (!canReviewContribution(req.user)) {
      throw new AppError('FORBIDDEN', 'Only administrators can review contributions.', 403);
    }

    const contribution = await Contribution.findById(req.params.id);
    if (!contribution) {
      throw new AppError('NOT_FOUND', 'Contribution not found.', 404);
    }

    if (contribution.workflowStatus !== WORKFLOW_STATUS.SUBMITTED) {
      throw new AppError('INVALID_STATE', 'Only submitted contributions can be moved to in_review.', 400);
    }

    contribution.workflowStatus = WORKFLOW_STATUS.IN_REVIEW;
    await contribution.save();

    await logAuditEvent({
      action: 'REVIEW_STARTED',
      entityType: 'Contribution',
      entityId: contribution._id,
      performedBy: req.user._id,
      details: { status: contribution.workflowStatus }
    });

    res.status(200).json({
      message: 'Contribution is now in review.',
      contribution
    });
  } catch (error) {
    next(error);
  }
}

export async function approveContribution(req, res, next) {
  try {
    if (!canReviewContribution(req.user)) {
      throw new AppError('FORBIDDEN', 'Only administrators have authority to approve content.', 403);
    }

    const { id } = req.params;
    const { comments } = req.body;

    const contribution = await Contribution.findById(id);
    if (!contribution) {
      throw new AppError('NOT_FOUND', 'Contribution not found.', 404);
    }

    // Idempotency: if already approved, return 200 with existing record
    if (contribution.workflowStatus === WORKFLOW_STATUS.APPROVED) {
      return res.status(200).json({
        message: 'Contribution is already approved.',
        contribution
      });
    }

    // State Guard: Only submitted or in_review contributions can be approved
    const APPROVABLE = [WORKFLOW_STATUS.SUBMITTED, WORKFLOW_STATUS.IN_REVIEW];
    if (!APPROVABLE.includes(contribution.workflowStatus)) {
      throw new AppError(
        'INVALID_STATE',
        `Cannot approve a contribution in "${contribution.workflowStatus}" state. Must be "submitted" or "in_review".`,
        400
      );
    }

    // Identify the frozen revision to approve
    const revision = await Revision.findById(contribution.currentDraftRevision);
    if (!revision) {
      throw new AppError('NO_REVISION', 'No submitted revision found to approve.', 400);
    }

    // Ensure revision is frozen immutable
    revision.isImmutable = true;
    await revision.save();

    // Atomic update to prevent race conditions / duplicate approval records
    const updatedContribution = await Contribution.findOneAndUpdate(
      {
        _id: id,
        workflowStatus: { $in: APPROVABLE }
      },
      {
        $set: {
          currentApprovedRevision: revision._id,
          workflowStatus: WORKFLOW_STATUS.APPROVED
        }
      },
      { new: true }
    );

    if (!updatedContribution) {
      const current = await Contribution.findById(id);
      if (current && current.workflowStatus === WORKFLOW_STATUS.APPROVED) {
        return res.status(200).json({
          message: 'Contribution is already approved.',
          contribution: current
        });
      }
      throw new AppError('INVALID_STATE', 'Contribution state changed during approval.', 400);
    }

    const review = await Review.create({
      contributionId: updatedContribution._id,
      revisionId: revision._id,
      reviewerId: req.user._id,
      decision: 'approved',
      comments: comments || 'Approved for official teaching guide publication.'
    });

    await logAuditEvent({
      action: 'CONTRIBUTION_APPROVED',
      entityType: 'Contribution',
      entityId: updatedContribution._id,
      performedBy: req.user._id,
      details: {
        revisionId: revision._id,
        version: revision.version,
        reviewId: review._id
      }
    });

    res.status(200).json({
      message: 'Revision approved successfully.',
      contribution: updatedContribution,
      approvedRevision: revision,
      review
    });
  } catch (error) {
    next(error);
  }
}

export async function requestChanges(req, res, next) {
  try {
    if (!canReviewContribution(req.user)) {
      throw new AppError('FORBIDDEN', 'Only administrators can request changes.', 403);
    }

    const { id } = req.params;
    const { comments } = req.body;

    if (!comments || !comments.trim()) {
      throw new AppError('VALIDATION_ERROR', 'Comments explaining requested changes are required.', 400);
    }

    const contribution = await Contribution.findById(id);
    if (!contribution) {
      throw new AppError('NOT_FOUND', 'Contribution not found.', 404);
    }

    // State Guard: Only submitted or in_review contributions can have changes requested
    const REVIEWABLE = [WORKFLOW_STATUS.SUBMITTED, WORKFLOW_STATUS.IN_REVIEW];
    if (!REVIEWABLE.includes(contribution.workflowStatus)) {
      throw new AppError(
        'INVALID_STATE',
        `Cannot request changes on a contribution in "${contribution.workflowStatus}" state. Must be "submitted" or "in_review".`,
        400
      );
    }

    const revision = await Revision.findById(contribution.currentDraftRevision);
    if (!revision) {
      throw new AppError('NO_REVISION', 'No revision found to review.', 400);
    }

    const updatedContribution = await Contribution.findOneAndUpdate(
      {
        _id: id,
        workflowStatus: { $in: REVIEWABLE }
      },
      {
        $set: { workflowStatus: WORKFLOW_STATUS.CHANGES_REQUESTED }
      },
      { new: true }
    );

    if (!updatedContribution) {
      throw new AppError('INVALID_STATE', 'Contribution state changed during review.', 400);
    }

    const review = await Review.create({
      contributionId: updatedContribution._id,
      revisionId: revision._id,
      reviewerId: req.user._id,
      decision: 'changes_requested',
      comments: comments.trim()
    });

    await logAuditEvent({
      action: 'CHANGES_REQUESTED',
      entityType: 'Contribution',
      entityId: updatedContribution._id,
      performedBy: req.user._id,
      details: {
        revisionId: revision._id,
        comments: comments.trim()
      }
    });

    res.status(200).json({
      message: 'Changes requested. Author can revise draft.',
      contribution: updatedContribution,
      review
    });
  } catch (error) {
    next(error);
  }
}

export async function rejectContribution(req, res, next) {
  try {
    if (!canReviewContribution(req.user)) {
      throw new AppError('FORBIDDEN', 'Only administrators can reject submissions.', 403);
    }

    const { id } = req.params;
    const { comments } = req.body;

    if (!comments || !comments.trim()) {
      throw new AppError('VALIDATION_ERROR', 'Comments explaining rejection are required.', 400);
    }

    const contribution = await Contribution.findById(id);
    if (!contribution) {
      throw new AppError('NOT_FOUND', 'Contribution not found.', 404);
    }

    // State Guard: Only submitted or in_review contributions can be rejected
    const REJECTABLE = [WORKFLOW_STATUS.SUBMITTED, WORKFLOW_STATUS.IN_REVIEW];
    if (!REJECTABLE.includes(contribution.workflowStatus)) {
      throw new AppError(
        'INVALID_STATE',
        `Cannot reject a contribution in "${contribution.workflowStatus}" state. Must be "submitted" or "in_review".`,
        400
      );
    }

    const revision = await Revision.findById(contribution.currentDraftRevision);

    const updatedContribution = await Contribution.findOneAndUpdate(
      {
        _id: id,
        workflowStatus: { $in: REJECTABLE }
      },
      {
        $set: { workflowStatus: WORKFLOW_STATUS.REJECTED }
      },
      { new: true }
    );

    if (!updatedContribution) {
      throw new AppError('INVALID_STATE', 'Contribution state changed during review.', 400);
    }

    const review = await Review.create({
      contributionId: updatedContribution._id,
      revisionId: revision?._id || contribution.currentDraftRevision,
      reviewerId: req.user._id,
      decision: 'rejected',
      comments: comments.trim()
    });

    await logAuditEvent({
      action: 'CONTRIBUTION_REJECTED',
      entityType: 'Contribution',
      entityId: updatedContribution._id,
      performedBy: req.user._id,
      details: { comments: comments.trim() }
    });

    res.status(200).json({
      message: 'Contribution submission rejected.',
      contribution: updatedContribution,
      review
    });
  } catch (error) {
    next(error);
  }
}

export async function getReviewsForContribution(req, res, next) {
  try {
    const { id } = req.params;
    const reviews = await Review.find({ contributionId: id })
      .populate('reviewerId', 'name email role')
      .populate('revisionId', 'version submittedAt')
      .sort({ createdAt: -1 });

    res.status(200).json({ reviews });
  } catch (error) {
    next(error);
  }
}
