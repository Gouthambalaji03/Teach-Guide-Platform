import { Section } from './sectionModel.js';
import { Chapter } from '../chapters/chapterModel.js';
import { AppError } from '../../middleware/errorHandler.js';
import { canCreateSection, isActiveUser } from '../auth/permissionService.js';
import { logAuditEvent } from '../audit/auditService.js';

export async function getSectionById(req, res, next) {
  try {
    const section = await Section.findById(req.params.id);
    if (!section) {
      throw new AppError('SECTION_NOT_FOUND', 'Section not found.', 404);
    }

    const chapter = await Chapter.findById(section.chapterId).populate('subjectId', 'name grade academicYear');

    res.status(200).json({
      section,
      chapter,
      canEdit: isActiveUser(req.user)
    });
  } catch (error) {
    next(error);
  }
}

export async function createSection(req, res, next) {
  try {
    if (!canCreateSection(req.user)) {
      throw new AppError('FORBIDDEN', 'Active account required to create sections.', 403);
    }

    const { chapterId, title, slug, sectionType, order, required, templateConfig } = req.body;

    if (!chapterId || !title || !slug) {
      throw new AppError('VALIDATION_ERROR', 'chapterId, title, and slug are required.', 400);
    }

    const chapter = await Chapter.findById(chapterId);
    if (!chapter) {
      throw new AppError('CHAPTER_NOT_FOUND', 'Associated chapter not found.', 404);
    }

    const existingSlug = await Section.findOne({ chapterId, slug });
    if (existingSlug) {
      throw new AppError('SLUG_EXISTS', 'A section with this slug already exists in this chapter.', 409);
    }

    const section = await Section.create({
      chapterId,
      title: title.trim(),
      slug: slug.trim(),
      sectionType: sectionType || 'custom',
      order: order !== undefined ? Number(order) : 1,
      required: required !== undefined ? Boolean(required) : true,
      templateConfig: templateConfig || {}
    });

    await logAuditEvent({
      action: 'SECTION_CREATED',
      entityType: 'Section',
      entityId: section._id,
      performedBy: req.user._id,
      details: { title: section.title, chapterId: section.chapterId }
    });

    res.status(201).json({ section });
  } catch (error) {
    next(error);
  }
}

export async function updateSection(req, res, next) {
  try {
    if (!isActiveUser(req.user)) {
      throw new AppError('FORBIDDEN', 'Active account required to update sections.', 403);
    }

    const section = await Section.findById(req.params.id);
    if (!section) {
      throw new AppError('SECTION_NOT_FOUND', 'Section not found.', 404);
    }

    const { title, sectionType, order, required, templateConfig } = req.body;

    if (title) section.title = title.trim();
    if (sectionType) section.sectionType = sectionType;
    if (order !== undefined) section.order = Number(order);
    if (required !== undefined) section.required = Boolean(required);
    if (templateConfig) section.templateConfig = templateConfig;

    await section.save();

    await logAuditEvent({
      action: 'SECTION_UPDATED',
      entityType: 'Section',
      entityId: section._id,
      performedBy: req.user._id,
      details: { title: section.title }
    });

    res.status(200).json({ section });
  } catch (error) {
    next(error);
  }
}
