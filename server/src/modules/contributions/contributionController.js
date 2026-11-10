import crypto from 'crypto';
import { Contribution } from './contributionModel.js';
import { Revision } from '../revisions/revisionModel.js';
import { Section } from '../sections/sectionModel.js';
import { AppError } from '../../middleware/errorHandler.js';
import {
  canReadContribution,
  canEditContribution,
  canSubmitContribution,
  isActiveUser
} from '../auth/permissionService.js';
import { WORKFLOW_STATUS } from '../../../../shared/constants/workflow.js';
import { logAuditEvent } from '../audit/auditService.js';

function extractPlainText(node) {
  if (!node) return '';
  if (typeof node === 'string') return node;
  if (node.text) return node.text;
  if (Array.isArray(node.content)) {
    return node.content.map(extractPlainText).join(' ');
  }
  return '';
}

function computeContentHash(contentJson) {
  return crypto
    .createHash('sha256')
    .update(JSON.stringify(contentJson))
    .digest('hex');
}

export async function getMyContributions(req, res, next) {
  try {
    if (!isActiveUser(req.user)) {
      throw new AppError('FORBIDDEN', 'Active account required.', 403);
    }

    const contributions = await Contribution.find({
      $or: [
        { authorId: req.user._id },
        { collaboratorIds: req.user._id }
      ]
    })
      .populate({
        path: 'sectionId',
        select: 'title slug sectionType chapterId',
        populate: {
          path: 'chapterId',
          select: 'title slug order isCourseLevel'
        }
      })
      .populate('authorId', 'name email role')
      .populate('collaboratorIds', 'name email role')
      .populate('currentDraftRevision')
      .populate('currentApprovedRevision')
      .sort({ updatedAt: -1 });

    res.status(200).json({ contributions });
  } catch (error) {
    next(error);
  }
}

export async function getSectionContributions(req, res, next) {
  try {
    const sectionId = req.params.sectionId || req.params.id;
    if (!sectionId) {
      throw new AppError('VALIDATION_ERROR', 'sectionId is required', 400);
    }
    const section = await Section.findById(sectionId);
    if (!section) {
      throw new AppError('SECTION_NOT_FOUND', 'Section not found.', 404);
    }

    let contribution = await Contribution.findOne({ sectionId })
      .populate('authorId', 'name email role')
      .populate('collaboratorIds', 'name email role')
      .populate('currentDraftRevision')
      .populate('currentApprovedRevision');

    // Common Collaboration: Any active volunteer or admin can initiate a draft if none exists
    if (!contribution && isActiveUser(req.user)) {
      const initialJson = section.templateConfig?.defaultTipTapJson || {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [{ type: 'text', text: `Draft content for ${section.title}` }]
          }
        ]
      };

      contribution = await Contribution.create({
        sectionId: section._id,
        authorId: req.user._id,
        collaboratorIds: [],
        workflowStatus: WORKFLOW_STATUS.DRAFT
      });

      const initialRevision = await Revision.create({
        contributionId: contribution._id,
        version: 1,
        contentJson: initialJson,
        plainTextIndex: extractPlainText(initialJson),
        contentHash: computeContentHash(initialJson),
        createdBy: req.user._id,
        isImmutable: false
      });

      contribution.currentDraftRevision = initialRevision._id;
      await contribution.save();

      contribution = await Contribution.findById(contribution._id)
        .populate('authorId', 'name email role')
        .populate('collaboratorIds', 'name email role')
        .populate('currentDraftRevision')
        .populate('currentApprovedRevision');
    }

    if (contribution) {
      const allowed = canReadContribution(req.user, contribution);
      if (!allowed) {
        throw new AppError('FORBIDDEN', 'Access denied. Account is inactive or suspended.', 403);
      }
    }

    const canEdit = contribution ? canEditContribution(req.user, contribution) : isActiveUser(req.user);

    res.status(200).json({
      contribution,
      canEdit
    });
  } catch (error) {
    next(error);
  }
}

export async function getContributionById(req, res, next) {
  try {
    const contribution = await Contribution.findById(req.params.id)
      .populate('sectionId')
      .populate('authorId', 'name email role')
      .populate('collaboratorIds', 'name email role')
      .populate('currentDraftRevision')
      .populate('currentApprovedRevision');

    if (!contribution) {
      throw new AppError('NOT_FOUND', 'Contribution not found.', 404);
    }

    if (!canReadContribution(req.user, contribution)) {
      throw new AppError('FORBIDDEN', 'Access denied.', 403);
    }

    const canEdit = canEditContribution(req.user, contribution);

    res.status(200).json({
      contribution,
      canEdit
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Optimistic Concurrency & Autosave Endpoint
 * Uses baseVersion to detect concurrent edits and prevent silent overwrites.
 */
export async function updateDraftContent(req, res, next) {
  try {
    const { id } = req.params;
    const { baseVersion, contentJson, mediaRefs } = req.body;

    if (!contentJson) {
      throw new AppError('VALIDATION_ERROR', 'contentJson is required.', 400);
    }

    const contribution = await Contribution.findById(id);
    if (!contribution) {
      throw new AppError('NOT_FOUND', 'Contribution not found.', 404);
    }

    if (!canEditContribution(req.user, contribution)) {
      throw new AppError(
        'FORBIDDEN',
        'You cannot edit this content because your account is suspended or this content is currently locked under administrator review.',
        403
      );
    }

    // Fetch the latest revision
    const latestRevision = await Revision.findOne({ contributionId: contribution._id }).sort({ version: -1 });

    // Optimistic Concurrency check
    if (baseVersion !== undefined && latestRevision && latestRevision.version !== Number(baseVersion)) {
      throw new AppError(
        'REVISION_CONFLICT',
        'This content changed since you opened it. Please reload to review the latest changes.',
        409,
        {
          currentVersion: latestRevision.version,
          baseVersion: Number(baseVersion)
        }
      );
    }

    let targetRevision = latestRevision;

    // If current revision is immutable (e.g. submitted or approved), create a new revision increment
    if (!targetRevision || targetRevision.isImmutable) {
      const newVersion = targetRevision ? targetRevision.version + 1 : 1;
      targetRevision = await Revision.create({
        contributionId: contribution._id,
        version: newVersion,
        contentJson,
        plainTextIndex: extractPlainText(contentJson),
        contentHash: computeContentHash(contentJson),
        mediaRefs: mediaRefs || [],
        createdBy: req.user._id,
        isImmutable: false
      });
      contribution.currentDraftRevision = targetRevision._id;
      contribution.workflowStatus = WORKFLOW_STATUS.DRAFT;
      await contribution.save();
    } else {
      // In-place update of mutable working draft
      targetRevision.contentJson = contentJson;
      targetRevision.plainTextIndex = extractPlainText(contentJson);
      targetRevision.contentHash = computeContentHash(contentJson);
      if (mediaRefs) targetRevision.mediaRefs = mediaRefs;
      await targetRevision.save();
    }

    // Add user to collaboratorIds if not author and not already listed
    if (
      String(contribution.authorId) !== String(req.user._id) &&
      !contribution.collaboratorIds.some((cid) => String(cid) === String(req.user._id))
    ) {
      contribution.collaboratorIds.push(req.user._id);
      await contribution.save();
    }

    res.status(200).json({
      message: 'Draft saved successfully.',
      revision: targetRevision,
      workflowStatus: contribution.workflowStatus
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Submit for admin review (freezes immutable snapshot)
 */
export async function submitForReview(req, res, next) {
  try {
    const { id } = req.params;
    const contribution = await Contribution.findById(id);
    if (!contribution) {
      throw new AppError('NOT_FOUND', 'Contribution not found.', 404);
    }

    if (!canSubmitContribution(req.user, contribution)) {
      throw new AppError(
        'FORBIDDEN',
        'You cannot submit this contribution in its current status.',
        403
      );
    }

    const currentDraft = await Revision.findById(contribution.currentDraftRevision);
    if (!currentDraft) {
      throw new AppError('NO_DRAFT', 'No draft content exists to submit.', 400);
    }

    // Freeze draft snapshot as immutable
    currentDraft.isImmutable = true;
    currentDraft.submittedAt = new Date();
    await currentDraft.save();

    contribution.workflowStatus = WORKFLOW_STATUS.SUBMITTED;
    await contribution.save();

    await logAuditEvent({
      action: 'CONTRIBUTION_SUBMITTED',
      entityType: 'Contribution',
      entityId: contribution._id,
      performedBy: req.user._id,
      details: {
        revisionId: currentDraft._id,
        version: currentDraft.version
      }
    });

    res.status(200).json({
      message: 'Contribution successfully submitted for administrator review.',
      contribution,
      submittedRevision: currentDraft
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Revision history
 */
export async function getRevisionHistory(req, res, next) {
  try {
    const { id } = req.params;
    const contribution = await Contribution.findById(id);
    if (!contribution) {
      throw new AppError('NOT_FOUND', 'Contribution not found.', 404);
    }

    if (!canReadContribution(req.user, contribution)) {
      throw new AppError('FORBIDDEN', 'Access denied.', 403);
    }

    const revisions = await Revision.find({ contributionId: contribution._id })
      .populate('createdBy', 'name email')
      .sort({ version: -1 });

    res.status(200).json({ revisions });
  } catch (error) {
    next(error);
  }
}
