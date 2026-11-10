import { Chapter } from './chapterModel.js';
import { Section } from '../sections/sectionModel.js';
import { Contribution } from '../contributions/contributionModel.js';
import { AppError } from '../../middleware/errorHandler.js';
import { canCreateChapter, isActiveUser } from '../auth/permissionService.js';
import { WORKFLOW_STATUS } from '../../../../shared/constants/workflow.js';
import { logAuditEvent } from '../audit/auditService.js';

export async function getChapters(req, res, next) {
  try {
    const filter = {};
    if (req.query.subjectId) {
      filter.subjectId = req.query.subjectId;
    }

    const chapters = await Chapter.find(filter)
      .populate('subjectId', 'name grade academicYear')
      .sort({ order: 1 });

    // Aggregate section counts and approved coverage
    const chaptersWithStats = await Promise.all(
      chapters.map(async (chap) => {
        const sections = await Section.find({ chapterId: chap._id });
        const sectionIds = sections.map((s) => s._id);

        const approvedContributionsCount = await Contribution.countDocuments({
          sectionId: { $in: sectionIds },
          workflowStatus: WORKFLOW_STATUS.APPROVED
        });

        const pendingReviewCount = await Contribution.countDocuments({
          sectionId: { $in: sectionIds },
          workflowStatus: { $in: [WORKFLOW_STATUS.SUBMITTED, WORKFLOW_STATUS.IN_REVIEW] }
        });

        return {
          ...chap.toObject(),
          stats: {
            totalSections: sections.length,
            approvedSections: approvedContributionsCount,
            inReviewSections: pendingReviewCount
          }
        };
      })
    );

    res.status(200).json({ chapters: chaptersWithStats });
  } catch (error) {
    next(error);
  }
}

export async function getChapterById(req, res, next) {
  try {
    const chapter = await Chapter.findById(req.params.id)
      .populate('subjectId', 'name grade academicYear');

    if (!chapter) {
      throw new AppError('CHAPTER_NOT_FOUND', 'Chapter not found.', 404);
    }

    const sections = await Section.find({ chapterId: chapter._id }).sort({ order: 1 });

    // For each section, attach contribution summary
    const sectionsWithContext = await Promise.all(
      sections.map(async (sec) => {
        const contribution = await Contribution.findOne({ sectionId: sec._id })
          .populate('authorId', 'name email')
          .populate('currentApprovedRevision', 'version submittedAt createdAt');

        return {
          ...sec.toObject(),
          contribution: contribution
            ? {
                _id: contribution._id,
                workflowStatus: contribution.workflowStatus,
                hasApprovedRevision: Boolean(contribution.currentApprovedRevision),
                hasDraftRevision: Boolean(contribution.currentDraftRevision),
                author: contribution.authorId
              }
            : null,
          canEdit: isActiveUser(req.user)
        };
      })
    );

    res.status(200).json({
      chapter,
      sections: sectionsWithContext
    });
  } catch (error) {
    next(error);
  }
}

export async function getSectionsForChapter(req, res, next) {
  try {
    const chapterId = req.params.chapterId || req.params.id;
    const chapter = await Chapter.findById(chapterId);
    if (!chapter) {
      throw new AppError('CHAPTER_NOT_FOUND', 'Chapter not found.', 404);
    }

    const sections = await Section.find({ chapterId: chapter._id }).sort({ order: 1 });
    res.status(200).json({ sections });
  } catch (error) {
    next(error);
  }
}

export async function createChapter(req, res, next) {
  try {
    if (!canCreateChapter(req.user)) {
      throw new AppError('FORBIDDEN', 'Active account required to create chapters.', 403);
    }

    const { subjectId, title, slug, order, isCourseLevel } = req.body;

    if (!subjectId || !title || !slug) {
      throw new AppError('VALIDATION_ERROR', 'subjectId, title and slug are required.', 400);
    }

    const existingSlug = await Chapter.findOne({ subjectId, slug });
    if (existingSlug) {
      throw new AppError('SLUG_EXISTS', 'A chapter with this slug already exists for this subject.', 409);
    }

    const chapter = await Chapter.create({
      subjectId,
      title: title.trim(),
      slug: slug.trim(),
      order: order !== undefined ? Number(order) : 1,
      isCourseLevel: Boolean(isCourseLevel)
    });

    await logAuditEvent({
      action: 'CHAPTER_CREATED',
      entityType: 'Chapter',
      entityId: chapter._id,
      performedBy: req.user._id,
      details: { title: chapter.title, subjectId: chapter.subjectId }
    });

    res.status(201).json({ chapter });
  } catch (error) {
    next(error);
  }
}

export async function updateChapter(req, res, next) {
  try {
    if (!isActiveUser(req.user)) {
      throw new AppError('FORBIDDEN', 'Active account required to update chapters.', 403);
    }

    const chapter = await Chapter.findById(req.params.id);
    if (!chapter) {
      throw new AppError('CHAPTER_NOT_FOUND', 'Chapter not found.', 404);
    }

    const { title, order, status } = req.body;

    if (title) chapter.title = title.trim();
    if (order !== undefined) chapter.order = Number(order);
    if (status) chapter.status = status;

    await chapter.save();

    await logAuditEvent({
      action: 'CHAPTER_UPDATED',
      entityType: 'Chapter',
      entityId: chapter._id,
      performedBy: req.user._id,
      details: { title: chapter.title, status: chapter.status }
    });

    res.status(200).json({ chapter });
  } catch (error) {
    next(error);
  }
}
