import express from 'express';
import { getChapters, getChapterById, getSectionsForChapter, createChapter, updateChapter } from './chapterController.js';
import { authenticate } from '../../middleware/auth.js';

const router = express.Router();

router.use(authenticate);

router.get('/', getChapters);
router.get('/:id', getChapterById);
router.get('/:chapterId/sections', getSectionsForChapter);
router.post('/', createChapter);
router.patch('/:id', updateChapter);

export default router;
