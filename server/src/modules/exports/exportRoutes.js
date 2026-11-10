import express from 'express';
import {
  createExport,
  getExports,
  getExportById,
  downloadExport,
  previewCanonicalBook
} from './exportController.js';

import { authenticate, requireRole } from '../../middleware/auth.js';
import { ROLES } from '../../../../shared/constants/roles.js';

const router = express.Router();

router.use(authenticate);

// List past exports and preview canonical book model (admin and volunteers)
router.get('/', getExports);
router.get('/preview/canonical', previewCanonicalBook);
router.get('/:id', getExportById);
router.get('/:id/download', downloadExport);


// Admin-only publish trigger
router.post('/', requireRole(ROLES.ADMIN), createExport);

export default router;
