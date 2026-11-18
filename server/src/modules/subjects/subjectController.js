import { Subject } from './subjectModel.js';
import { Chapter } from '../chapters/chapterModel.js';
import { Section } from '../sections/sectionModel.js';
import { AppError } from '../../middleware/errorHandler.js';
import { seedGrade10Mathematics } from './seedGrade10.js';
import { logAuditEvent } from '../audit/auditService.js';

export async function getSubjects(req, res, next) {
  try {
    const subjects = await Subject.find().sort({ grade: 1, name: 1 });
    res.status(200).json({ subjects });
  } catch (error) {
    next(error);
  }
}

export async function getSubjectById(req, res, next) {
  try {
    const subject = await Subject.findById(req.params.id);
    if (!subject) {
      throw new AppError('SUBJECT_NOT_FOUND', 'Subject not found.', 404);
    }

    const chapters = await Chapter.find({ subjectId: subject._id })
      .sort({ order: 1 });

    res.status(200).json({ subject, chapters });
  } catch (error) {
    next(error);
  }
}

export async function getChaptersForSubject(req, res, next) {
  try {
    const subjectId = req.params.subjectId || req.params.id;
    const subject = await Subject.findById(subjectId);
    if (!subject) {
      throw new AppError('SUBJECT_NOT_FOUND', 'Subject not found.', 404);
    }

    const chapters = await Chapter.find({ subjectId: subject._id })
      .sort({ order: 1 });

    res.status(200).json({ chapters });
  } catch (error) {
    next(error);
  }
}

export async function createSubject(req, res, next) {
  try {
    const { name, grade, academicYear } = req.body;
    if (!name || !grade) {
      throw new AppError('VALIDATION_ERROR', 'Name and grade are required.', 400);
    }

    const existing = await Subject.findOne({
      name: name.trim(),
      grade: grade.trim(),
      academicYear: academicYear?.trim() || '2026-2027'
    });

    if (existing) {
      throw new AppError('SUBJECT_EXISTS', 'A subject with this name, grade and academic year already exists.', 409);
    }

    const subject = await Subject.create({
      name: name.trim(),
      grade: grade.trim(),
      academicYear: academicYear?.trim() || '2026-2027',
      templateVersion: 'v1.0'
    });

    await logAuditEvent({
      action: 'SUBJECT_CREATED',
      entityType: 'Subject',
      entityId: subject._id,
      performedBy: req.user._id,
      details: { name: subject.name, grade: subject.grade }
    });

    res.status(201).json({ subject });
  } catch (error) {
    next(error);
  }
}

export async function seedPilot(req, res, next) {
  try {
    const subject = await seedGrade10Mathematics();

    await logAuditEvent({
      action: 'PILOT_SEEDED',
      entityType: 'Subject',
      entityId: subject._id,
      performedBy: req.user?._id || null,
      details: { name: subject.name, grade: subject.grade }
    });

    const chapters = await Chapter.find({ subjectId: subject._id }).select('_id');
    const chapterIds = chapters.map(ch => ch._id);
    const chaptersCount = chapters.length;
    const sectionsCount = await Section.countDocuments({ chapterId: { $in: chapterIds } });

    res.status(200).json({
      message: 'Grade 10 Mathematics pilot curriculum seeded successfully.',
      subject,
      stats: { chaptersCount, sectionsCount }
    });
  } catch (error) {
    next(error);
  }
}
