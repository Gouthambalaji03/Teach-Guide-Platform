import path from 'path';
import fs from 'fs';
import { Export } from './exportModel.js';
import { Subject } from '../subjects/subjectModel.js';
import { buildCanonicalBookModel } from './canonicalBookModel.js';
import { renderCanonicalBookToPdf } from './pdfRenderer.js';
import { renderCanonicalBookToDocx } from './docxRenderer.js';
import { AppError } from '../../middleware/errorHandler.js';
import { canPublish } from '../auth/permissionService.js';
import { config } from '../../config/env.js';
import { EXPORT_FORMAT, EXPORT_STATUS } from '../../../../shared/constants/workflow.js';
import { logAuditEvent } from '../audit/auditService.js';

export async function createExport(req, res, next) {
  try {
    if (!canPublish(req.user)) {
      throw new AppError('FORBIDDEN', 'Only administrators have authority to publish official editions.', 403);
    }

    const { subjectId, format, editionTitle } = req.body;

    if (!subjectId || !format) {
      throw new AppError('VALIDATION_ERROR', 'subjectId and format (pdf or docx) are required.', 400);
    }

    if (!Object.values(EXPORT_FORMAT).includes(format)) {
      throw new AppError('VALIDATION_ERROR', `Invalid format: ${format}. Supported formats: pdf, docx.`, 400);
    }

    const subject = await Subject.findById(subjectId);
    if (!subject) {
      throw new AppError('SUBJECT_NOT_FOUND', 'Subject not found.', 404);
    }

    const title = editionTitle?.trim() || `${subject.grade} ${subject.name} - Official Teaching Guide`;

    // Initialize export record
    const exportRecord = await Export.create({
      requestedBy: req.user._id,
      subjectId: subject._id,
      editionTitle: title,
      format,
      status: EXPORT_STATUS.PROCESSING,
      manifest: []
    });

    try {
      // 1. Build canonical book model (selects ONLY approved revisions)
      const bookModel = await buildCanonicalBookModel(subject._id, title);

      // Capture manifest
      exportRecord.manifest = bookModel.manifest;

      // 2. Generate selected format independently
      let result;
      if (format === EXPORT_FORMAT.PDF) {
        result = await renderCanonicalBookToPdf(bookModel);
      } else {
        result = await renderCanonicalBookToDocx(bookModel);
      }

      exportRecord.status = EXPORT_STATUS.COMPLETED;
      exportRecord.storageKey = result.filename;
      exportRecord.fileSizeBytes = result.sizeBytes;
      await exportRecord.save();

      await logAuditEvent({
        action: 'EXPORT_GENERATED',
        entityType: 'Export',
        entityId: exportRecord._id,
        performedBy: req.user._id,
        details: {
          format,
          editionTitle: title,
          manifestSize: bookModel.manifest.length
        }
      });

      res.status(201).json({
        export: exportRecord,
        warnings: bookModel.warnings,
        downloadUrl: `/api/v1/exports/${exportRecord._id}/download`
      });
    } catch (genErr) {
      exportRecord.status = EXPORT_STATUS.FAILED;
      exportRecord.errorCode = 'EXPORT_GENERATION_FAILED';
      exportRecord.errorMessage = genErr.message;
      await exportRecord.save();
      throw genErr;
    }
  } catch (error) {
    next(error);
  }
}

export async function getExports(req, res, next) {
  try {
    const filter = {};
    if (req.query.subjectId) filter.subjectId = req.query.subjectId;

    const exportsList = await Export.find(filter)
      .populate('requestedBy', 'name email role')
      .populate('subjectId', 'name grade academicYear')
      .sort({ createdAt: -1 });

    res.status(200).json({ exports: exportsList });
  } catch (error) {
    next(error);
  }
}

export async function getExportById(req, res, next) {
  try {
    const exportRecord = await Export.findById(req.params.id)
      .populate('requestedBy', 'name email role')
      .populate('subjectId', 'name grade academicYear');

    if (!exportRecord) {
      throw new AppError('NOT_FOUND', 'Export record not found.', 404);
    }

    res.status(200).json({
      export: exportRecord,
      downloadUrl: `/api/v1/exports/${exportRecord._id}/download`
    });
  } catch (error) {
    next(error);
  }
}

export async function downloadExport(req, res, next) {
  try {
    const exportRecord = await Export.findById(req.params.id);
    if (!exportRecord) {
      throw new AppError('NOT_FOUND', 'Export record not found.', 404);
    }

    if (exportRecord.status !== EXPORT_STATUS.COMPLETED || !exportRecord.storageKey) {
      throw new AppError('EXPORT_NOT_READY', 'Export is still processing or has failed.', 400);
    }

    const safeFilename = path.basename(exportRecord.storageKey);
    const filePath = path.join(config.exportTempDir, safeFilename);

    if (!fs.existsSync(filePath)) {
      throw new AppError('FILE_NOT_FOUND', 'Generated file is no longer available on server.', 404);
    }

    const mimeType =
      exportRecord.format === EXPORT_FORMAT.PDF
        ? 'application/pdf'
        : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

    res.setHeader('Content-Type', mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}"`);

    const stream = fs.createReadStream(filePath);
    stream.pipe(res);
  } catch (error) {
    next(error);
  }
}

export async function previewCanonicalBook(req, res, next) {
  try {
    const { subjectId, editionTitle } = req.query;
    let targetSubjectId = subjectId;

    if (!targetSubjectId) {
      const firstSubject = await Subject.findOne();
      if (!firstSubject) {
        throw new AppError('SUBJECT_NOT_FOUND', 'No curriculum subject found.', 404);
      }
      targetSubjectId = firstSubject._id;
    }

    const title = editionTitle?.trim() || 'Grade 10 Mathematics - Official Teaching Guide';
    const bookModel = await buildCanonicalBookModel(targetSubjectId, title);

    res.status(200).json({ bookModel });
  } catch (error) {
    next(error);
  }
}

