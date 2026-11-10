import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { User } from '../src/modules/users/userModel.js';
import { Subject } from '../src/modules/subjects/subjectModel.js';
import { Chapter } from '../src/modules/chapters/chapterModel.js';
import { Section } from '../src/modules/sections/sectionModel.js';
import { ACCOUNT_STATUS } from '../../shared/constants/roles.js';

describe('Curriculum & Common Collaboration API Integration Tests', () => {
  const TEST_MONGO_URI = 'mongodb://localhost:27017/teach_guide_test_curriculum';
  let adminToken;
  let volunteerToken;
  let suspendedToken;
  let subjectId;

  beforeAll(async () => {
    await connectDB(TEST_MONGO_URI);
  });

  afterAll(async () => {
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.dropDatabase();
    }
    await disconnectDB();
  });

  beforeEach(async () => {
    await User.deleteMany({});
    await Subject.deleteMany({});
    await Chapter.deleteMany({});
    await Section.deleteMany({});

    // Register admin (first user)
    const adminRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Admin Coordinator',
        email: 'admin@curriculum.org',
        password: 'AdminPassword123!'
      });
    adminToken = adminRes.body.token;

    // Register active volunteer (second user)
    const volRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Volunteer Teacher',
        email: 'teacher@curriculum.org',
        password: 'TeacherPassword123!',
        centreId: 'South Centre'
      });
    volunteerToken = volRes.body.token;

    // Register suspended user
    const suspRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Suspended Volunteer',
        email: 'suspended@curriculum.org',
        password: 'SuspendedPassword123!'
      });
    suspendedToken = suspRes.body.token;
    await User.findByIdAndUpdate(suspRes.body.user._id, { accountStatus: ACCOUNT_STATUS.SUSPENDED });
  });

  describe('Subject & Pilot Seeding', () => {
    it('allows admin to seed the Grade 10 Mathematics pilot structure', async () => {
      const res = await request(app)
        .post('/api/v1/subjects/seed/grade10')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.subject).toBeDefined();
      expect(res.body.subject.name).toBe('Mathematics');
      expect(res.body.subject.grade).toBe('Grade 10');
      expect(res.body.stats.chaptersCount).toBe(9); // Course-level guide + 8 chapters
      expect(res.body.stats.sectionsCount).toBeGreaterThan(50);
    });

    it('DENIES volunteers from seeding curriculum structure (denied case)', async () => {
      const res = await request(app)
        .post('/api/v1/subjects/seed/grade10')
        .set('Authorization', `Bearer ${volunteerToken}`);

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('FORBIDDEN');
    });

    it('allows active registered volunteers to browse subjects and chapters across the guide', async () => {
      // Seed first
      await request(app)
        .post('/api/v1/subjects/seed/grade10')
        .set('Authorization', `Bearer ${adminToken}`);

      // Volunteer fetches subjects
      const subRes = await request(app)
        .get('/api/v1/subjects')
        .set('Authorization', `Bearer ${volunteerToken}`);

      expect(subRes.status).toBe(200);
      expect(subRes.body.subjects.length).toBe(1);

      // Volunteer fetches chapters
      const chapRes = await request(app)
        .get(`/api/v1/chapters?subjectId=${subRes.body.subjects[0]._id}`)
        .set('Authorization', `Bearer ${volunteerToken}`);

      expect(chapRes.status).toBe(200);
      expect(chapRes.body.chapters.length).toBe(9);
      expect(chapRes.body.chapters[0].title).toContain('Course-Level Guide');
    });

    it('running the seed script repeatedly is idempotent and does not create duplicate subjects, chapters, or sections', async () => {
      // Run seed 1
      const res1 = await request(app)
        .post('/api/v1/subjects/seed/grade10')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res1.status).toBe(200);

      const subjectsCount1 = await Subject.countDocuments();
      const chaptersCount1 = await Chapter.countDocuments();
      const sectionsCount1 = await Section.countDocuments();

      // Run seed 2
      const res2 = await request(app)
        .post('/api/v1/subjects/seed/grade10')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res2.status).toBe(200);

      const subjectsCount2 = await Subject.countDocuments();
      const chaptersCount2 = await Chapter.countDocuments();
      const sectionsCount2 = await Section.countDocuments();

      expect(subjectsCount2).toBe(subjectsCount1);
      expect(chaptersCount2).toBe(chaptersCount1);
      expect(sectionsCount2).toBe(sectionsCount1);
    });

    it('allows volunteers to fetch chapters via GET /api/v1/subjects/:subjectId/chapters and sections via GET /api/v1/chapters/:chapterId/sections', async () => {
      await request(app)
        .post('/api/v1/subjects/seed/grade10')
        .set('Authorization', `Bearer ${adminToken}`);

      const subRes = await request(app)
        .get('/api/v1/subjects')
        .set('Authorization', `Bearer ${volunteerToken}`);
      const subjectId = subRes.body.subjects[0]._id;

      const chapRes = await request(app)
        .get(`/api/v1/subjects/${subjectId}/chapters`)
        .set('Authorization', `Bearer ${volunteerToken}`);
      expect(chapRes.status).toBe(200);
      expect(chapRes.body.chapters.length).toBe(9);

      const chapterId = chapRes.body.chapters[1]._id;
      const secRes = await request(app)
        .get(`/api/v1/chapters/${chapterId}/sections`)
        .set('Authorization', `Bearer ${volunteerToken}`);
      expect(secRes.status).toBe(200);
      expect(secRes.body.sections.length).toBe(14);
    });
  });

  describe('Common Collaborative Chapter & Section Management', () => {
    beforeEach(async () => {
      const seedRes = await request(app)
        .post('/api/v1/subjects/seed/grade10')
        .set('Authorization', `Bearer ${adminToken}`);
      subjectId = seedRes.body.subject._id;
    });

    it('allows any active registered volunteer to create a chapter without assignment', async () => {
      const res = await request(app)
        .post('/api/v1/chapters')
        .set('Authorization', `Bearer ${volunteerToken}`)
        .send({
          subjectId,
          title: 'Chapter 9: Mathematical Modelling',
          slug: 'mathematical-modelling',
          order: 9
        });

      expect(res.status).toBe(201);
      expect(res.body.chapter.title).toBe('Chapter 9: Mathematical Modelling');
      expect(res.body.chapter.slug).toBe('mathematical-modelling');
    });

    it('allows any active registered volunteer to create a section in a chapter without assignment', async () => {
      // Find a chapter
      const chapter = await Chapter.findOne({ slug: 'relations-and-functions' });

      const res = await request(app)
        .post('/api/v1/sections')
        .set('Authorization', `Bearer ${volunteerToken}`)
        .send({
          chapterId: chapter._id,
          title: 'Special Extra Practice Problems',
          slug: 'special-extra-practice',
          sectionType: 'worked_examples',
          order: 99
        });

      expect(res.status).toBe(201);
      expect(res.body.section.title).toBe('Special Extra Practice Problems');
      expect(res.body.section.slug).toBe('special-extra-practice');
    });

    it('allows active registered volunteers to update chapter title and details', async () => {
      const chapter = await Chapter.findOne({ slug: 'relations-and-functions' });

      const res = await request(app)
        .patch(`/api/v1/chapters/${chapter._id}`)
        .set('Authorization', `Bearer ${volunteerToken}`)
        .send({
          title: 'Chapter 1: Relations and Functions (Enhanced)'
        });

      expect(res.status).toBe(200);
      expect(res.body.chapter.title).toBe('Chapter 1: Relations and Functions (Enhanced)');
    });

    it('allows active registered volunteers to update section details', async () => {
      const section = await Section.findOne();

      const res = await request(app)
        .patch(`/api/v1/sections/${section._id}`)
        .set('Authorization', `Bearer ${volunteerToken}`)
        .send({
          title: 'Updated Section Header'
        });

      expect(res.status).toBe(200);
      expect(res.body.section.title).toBe('Updated Section Header');
    });

    it('DENIES suspended users from creating chapters (denied case)', async () => {
      const res = await request(app)
        .post('/api/v1/chapters')
        .set('Authorization', `Bearer ${suspendedToken}`)
        .send({
          subjectId,
          title: 'Forbidden Chapter',
          slug: 'forbidden-chapter',
          order: 10
        });

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('ACCOUNT_SUSPENDED');
    });

    it('DENIES unauthenticated users from creating sections (denied case)', async () => {
      const chapter = await Chapter.findOne();

      const res = await request(app)
        .post('/api/v1/sections')
        .send({
          chapterId: chapter._id,
          title: 'Unauthenticated Section',
          slug: 'unauthenticated-section'
        });

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('AUTH_REQUIRED');
    });
  });
});
