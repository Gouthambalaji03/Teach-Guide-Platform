import express from 'express';
import {
  uploadMiddleware,
  uploadMedia,
  getMediaFile,
  getMediaMetadata
} from './mediaController.js';
import { authenticate } from '../../middleware/auth.js';

const router = express.Router();

// File streaming endpoint (authenticated or cookie)
router.get('/file/:storageKey', authenticate, getMediaFile);

// Metadata & Upload endpoints
router.get('/:id', authenticate, getMediaMetadata);
router.post('/upload', authenticate, uploadMiddleware, uploadMedia);

export default router;
