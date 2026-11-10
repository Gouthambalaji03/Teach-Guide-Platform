import express from 'express';
import { getSectionById, createSection, updateSection } from './sectionController.js';
import { getSectionContributions } from '../contributions/contributionController.js';
import { authenticate } from '../../middleware/auth.js';

const router = express.Router();

router.use(authenticate);

router.get('/:id/contributions', getSectionContributions);
router.get('/:id', getSectionById);
router.post('/', createSection);
router.patch('/:id', updateSection);

export default router;
