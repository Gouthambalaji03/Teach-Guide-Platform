import express from 'express';
import { getSubjects, getSubjectById, getChaptersForSubject, createSubject, seedPilot } from './subjectController.js';
import { authenticate, requireRole } from '../../middleware/auth.js';
import { ROLES } from '../../../../shared/constants/roles.js';

const router = express.Router();

router.use(authenticate);

router.get('/', getSubjects);
router.get('/:id', getSubjectById);
router.get('/:subjectId/chapters', getChaptersForSubject);
router.post('/', requireRole(ROLES.ADMIN), createSubject);
router.post('/seed/grade10', requireRole(ROLES.ADMIN), seedPilot);

export default router;
