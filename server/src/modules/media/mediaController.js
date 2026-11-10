import multer from 'multer';
import { Media } from './mediaModel.js';
import { storeFile, getFileStream } from './storageService.js';
import { AppError } from '../../middleware/errorHandler.js';
import { config } from '../../config/env.js';
import { MEDIA_VISIBILITY } from '../../../../shared/constants/workflow.js';
import { logAuditEvent } from '../audit/auditService.js';

const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/svg+xml',
  'image/gif'
];

export const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: config.maxUploadBytes
  },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      return cb(
        new AppError('INVALID_FILE_TYPE', `Unsupported file type: ${file.mimetype}. Allowed types: JPEG, PNG, WEBP, SVG, GIF.`, 400),
        false
      );
    }
    cb(null, true);
  }
}).single('file');

export async function uploadMedia(req, res, next) {
  try {
    if (!req.file) {
      throw new AppError('FILE_REQUIRED', 'Please select an image file to upload.', 400);
    }

    const { altText, caption, visibility } = req.body;

    const { storageKey, sizeBytes } = await storeFile(
      req.file.buffer,
      req.file.originalname,
      req.file.mimetype
    );

    const media = await Media.create({
      storageKey,
      originalFilename: req.file.originalname,
      mimeType: req.file.mimetype,
      sizeBytes,
      altText: altText || '',
      caption: caption || '',
      uploadedBy: req.user._id,
      visibility: visibility || MEDIA_VISIBILITY.PRIVATE
    });

    await logAuditEvent({
      action: 'MEDIA_UPLOADED',
      entityType: 'Media',
      entityId: media._id,
      performedBy: req.user._id,
      details: {
        filename: media.originalFilename,
        sizeBytes: media.sizeBytes,
        mimeType: media.mimeType
      }
    });

    res.status(201).json({
      media: {
        ...media.toObject(),
        url: `/api/v1/media/file/${storageKey}`
      }
    });
  } catch (error) {
    next(error);
  }
}

export async function getMediaFile(req, res, next) {
  try {
    const { storageKey } = req.params;
    const media = await Media.findOne({ storageKey });

    if (!media) {
      throw new AppError('NOT_FOUND', 'Media file not found.', 404);
    }

    const fileStreamObj = await getFileStream(storageKey);
    if (!fileStreamObj) {
      throw new AppError('NOT_FOUND', 'File not present on storage server.', 404);
    }

    res.setHeader('Content-Type', media.mimeType);
    res.setHeader('Content-Length', fileStreamObj.size);
    res.setHeader('Cache-Control', 'private, max-age=86400');

    fileStreamObj.stream.pipe(res);
  } catch (error) {
    next(error);
  }
}

export async function getMediaMetadata(req, res, next) {
  try {
    const media = await Media.findById(req.params.id).populate('uploadedBy', 'name email');
    if (!media) {
      throw new AppError('NOT_FOUND', 'Media record not found.', 404);
    }

    res.status(200).json({
      media: {
        ...media.toObject(),
        url: `/api/v1/media/file/${media.storageKey}`
      }
    });
  } catch (error) {
    next(error);
  }
}
