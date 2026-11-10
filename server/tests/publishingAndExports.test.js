import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { User } from '../src/modules/users/userModel.js';
import { Subject } from '../src/modules/subjects/subjectModel.js';
import { Chapter } from '../src/modules/chapters/chapterModel.js';
import { Section } from '../src/modules/sections/sectionModel.js';
import { Contribution } from '../src/modules/contributions/contributionModel.js';
import { Revision } from '../src/modules/revisions/revisionModel.js';
import { Export } from '../src/modules/exports/exportModel.js';
import { EXPORT_FORMAT, EXPORT_STATUS } from '../../shared/constants/workflow.js';

describe('Publishing & Canonical Book Model Export Integration Tests', () => {
  const TEST_MONGO_URI = 'mongodb://localhost:27017/teach_guide_test_exports';
  let adminToken;
  let volunteerToken;
  let subjectId;
  let approvedSectionId;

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
    await Contribution.deleteMany({});
    await Revision.deleteMany({});
    await Export.deleteMany({});

    // Register admin
    const adminRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Export Admin',
        email: 'admin@exporttest.org',
        password: 'AdminPassword123!'
      });
    adminToken = adminRes.body.token;

    // Register volunteer
    const volRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Volunteer Writer',
        email: 'writer@exporttest.org',
        password: 'Password123!'
      });
    volunteerToken = volRes.body.token;

    // Seed pilot curriculum
    const seedRes = await request(app)
      .post('/api/v1/subjects/seed/grade10')
      .set('Authorization', `Bearer ${adminToken}`);
    subjectId = seedRes.body.subject._id;

    // Grab 2 sections from chapter 1
    const chapter = await Chapter.findOne({ slug: 'relations-and-functions' });
    const sections = await Section.find({ chapterId: chapter._id }).sort({ order: 1 });
    approvedSectionId = sections[0]._id;

    // In Common Collaboration, volunteer writes & submits section 1 directly without assignment
    const getRes = await request(app)
      .get(`/api/v1/sections/${approvedSectionId}/contributions`)
      .set('Authorization', `Bearer ${volunteerToken}`);
    const contribId = getRes.body.contribution._id;

    await request(app)
      .patch(`/api/v1/contributions/${contribId}`)
      .set('Authorization', `Bearer ${volunteerToken}`)
      .send({
        baseVersion: 1,
        contentJson: {
          type: 'doc',
          content: [
            {
              type: 'heading',
              attrs: { level: 2 },
              content: [{ type: 'text', text: 'Relations and Cartesian Product' }]
            },
            {
              type: 'paragraph',
              content: [
                { type: 'text', text: 'An ordered pair consists of two objects in a given fixed order.' }
              ]
            },
            {
              type: 'math',
              attrs: { latex: 'A \\times B = \\{(a, b) : a \\in A, b \\in B\\}' }
            }
          ]
        }
      });

    await request(app)
      .post(`/api/v1/contributions/${contribId}/submit`)
      .set('Authorization', `Bearer ${volunteerToken}`);

    // Admin approves section 1
    await request(app)
      .post(`/api/v1/contributions/${contribId}/approve`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ comments: 'Excellent overview and math formulation.' });

    // Section 2 has NO approved revision (either empty or unapproved draft)
  });

  it('DENIES volunteers from triggering publication exports (non-negotiable invariant)', async () => {
    const res = await request(app)
      .post('/api/v1/exports')
      .set('Authorization', `Bearer ${volunteerToken}`)
      .send({
        subjectId,
        format: EXPORT_FORMAT.DOCX
      });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('generates editable DOCX edition from canonical model excluding unapproved drafts', async () => {
    const res = await request(app)
      .post('/api/v1/exports')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        subjectId,
        format: EXPORT_FORMAT.DOCX,
        editionTitle: 'Grade 10 Mathematics - Official Pilot Edition'
      });

    expect(res.status).toBe(201);
    expect(res.body.export).toBeDefined();
    expect(res.body.export.status).toBe(EXPORT_STATUS.COMPLETED);
    expect(res.body.export.format).toBe(EXPORT_FORMAT.DOCX);
    expect(res.body.export.fileSizeBytes).toBeGreaterThan(1000);
    expect(res.body.export.manifest.length).toBe(1); // Only the 1 approved section is in the manifest!
    expect(res.body.export.manifest[0].sectionId).toBe(String(approvedSectionId));
    expect(res.body.warnings.length).toBeGreaterThan(0); // Warns about missing required sections
  });

  it('generates print-ready PDF edition independently from canonical model', async () => {
    const res = await request(app)
      .post('/api/v1/exports')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        subjectId,
        format: EXPORT_FORMAT.PDF,
        editionTitle: 'Grade 10 Mathematics - PDF Pilot Guidebook'
      });

    expect(res.status).toBe(201);
    expect(res.body.export.status).toBe(EXPORT_STATUS.COMPLETED);
    expect(res.body.export.format).toBe(EXPORT_FORMAT.PDF);
    expect(res.body.export.storageKey).toContain('.pdf');
    expect(res.body.export.manifest.length).toBe(1);

    // Download generated PDF
    const downloadRes = await request(app)
      .get(`/api/v1/exports/${res.body.export._id}/download`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(downloadRes.status).toBe(200);
    expect(downloadRes.headers['content-type']).toBe('application/pdf');
    expect(downloadRes.body.length).toBeGreaterThan(100);
  });
});
