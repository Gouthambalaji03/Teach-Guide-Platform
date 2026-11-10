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
        $in: [WORKFLOW_STATUS.SUBMITTED, WORKFLOW_STATUS.IN_REVIEW, WORKFLOW_STATUS.CHANGES_REQUESTED]
      }
    };

    const contributions = await Contribution.find(filter)
      .populate('authorId', 'name email role centreId')
      .populate('currentDraftRevision')
      .populate('currentApprovedRevision')
      .sort({ updatedAt: -1 });

    const queueItems = await Promise.all(
      contributions.map(async (c) => {
        const section = await Section.findById(c.sectionId);
        let chapter = null;
        if (section) {
          chapter = await Chapter.findById(section.chapterId).populate('subjectId', 'name grade');
        }
        return {
          ...c.toObject(),
          section,
          chapter
        };
      })
    );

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

    // Identify the frozen revision to approve
    const revision = await Revision.findById(contribution.currentDraftRevision);
    if (!revision) {
      throw new AppError('NO_REVISION', 'No submitted revision found to approve.', 400);
    }

    // Ensure revision is frozen immutable
    revision.isImmutable = true;
    await revision.save();

    // Attach approved revision
    contribution.currentApprovedRevision = revision._id;
    contribution.workflowStatus = WORKFLOW_STATUS.APPROVED;
    await contribution.save();

    const review = await Review.create({
      contributionId: contribution._id,
      revisionId: revision._id,
      reviewerId: req.user._id,
      decision: 'approved',
      comments: comments || 'Approved for official teaching guide publication.'
    });

    await logAuditEvent({
      action: 'CONTRIBUTION_APPROVED',
      entityType: 'Contribution',
      entityId: contribution._id,
      performedBy: req.user._id,
      details: {
        revisionId: revision._id,
        version: revision.version,
        reviewId: review._id
      }
    });

    res.status(200).json({
      message: 'Revision approved successfully.',
      contribution,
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

    const revision = await Revision.findById(contribution.currentDraftRevision);
    if (!revision) {
      throw new AppError('NO_REVISION', 'No revision found to review.', 400);
    }

    contribution.workflowStatus = WORKFLOW_STATUS.CHANGES_REQUESTED;
    await contribution.save();

    const review = await Review.create({
      contributionId: contribution._id,
      revisionId: revision._id,
      reviewerId: req.user._id,
      decision: 'changes_requested',
      comments: comments.trim()
    });

    await logAuditEvent({
      action: 'CHANGES_REQUESTED',
      entityType: 'Contribution',
      entityId: contribution._id,
      performedBy: req.user._id,
      details: {
        revisionId: revision._id,
        comments: comments.trim()
      }
    });

    res.status(200).json({
      message: 'Changes requested. Author can revise draft.',
      contribution,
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

    const revision = await Revision.findById(contribution.currentDraftRevision);

    contribution.workflowStatus = WORKFLOW_STATUS.REJECTED;
    await contribution.save();

    const review = await Review.create({
      contributionId: contribution._id,
      revisionId: revision?._id || contribution.currentDraftRevision,
      reviewerId: req.user._id,
      decision: 'rejected',
      comments: comments.trim()
    });

    await logAuditEvent({
      action: 'CONTRIBUTION_REJECTED',
      entityType: 'Contribution',
      entityId: contribution._id,
      performedBy: req.user._id,
      details: { comments: comments.trim() }
    });

    res.status(200).json({
      message: 'Contribution submission rejected.',
      contribution,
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
