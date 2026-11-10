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
import { ACCOUNT_STATUS } from '../../shared/constants/roles.js';
import { WORKFLOW_STATUS } from '../../shared/constants/workflow.js';

describe('Contributions & Common Collaboration Concurrency API Integration Tests', () => {
  const TEST_MONGO_URI = 'mongodb://localhost:27017/teach_guide_test_contributions';
  let adminToken;
  let volunteer1Token;
  let volunteer2Token;
  let suspendedToken;
  let volunteer1UserId;
  let volunteer2UserId;
  let testSectionId;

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

    // Register admin
    const adminRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Curriculum Admin',
        email: 'admin@teachguide.org',
        password: 'AdminPassword123!'
      });
    adminToken = adminRes.body.token;

    // Register volunteer 1
    const vol1Res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Volunteer Alice',
        email: 'alice@teachguide.org',
        password: 'Password123!'
      });
    volunteer1Token = vol1Res.body.token;
    volunteer1UserId = vol1Res.body.user._id;

    // Register volunteer 2 (collaborator)
    const vol2Res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Volunteer Bob',
        email: 'bob@teachguide.org',
        password: 'Password123!'
      });
    volunteer2Token = vol2Res.body.token;
    volunteer2UserId = vol2Res.body.user._id;

    // Register suspended volunteer
    const suspRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Suspended Volunteer',
        email: 'suspended@teachguide.org',
        password: 'Password123!'
      });
    suspendedToken = suspRes.body.token;
    await User.findByIdAndUpdate(suspRes.body.user._id, { accountStatus: ACCOUNT_STATUS.SUSPENDED });

    // Seed pilot
    await request(app)
      .post('/api/v1/subjects/seed/grade10')
      .set('Authorization', `Bearer ${adminToken}`);

    const sec = await Section.findOne({ sectionType: 'chapter_overview' });
    testSectionId = sec._id;
  });

  it('allows any active registered volunteer to access and initialize section draft without assignment', async () => {
    const res = await request(app)
      .get(`/api/v1/sections/${testSectionId}/contributions`)
      .set('Authorization', `Bearer ${volunteer1Token}`);

    expect(res.status).toBe(200);
    expect(res.body.contribution).toBeDefined();
    expect(res.body.canEdit).toBe(true);
    expect(res.body.contribution.workflowStatus).toBe(WORKFLOW_STATUS.DRAFT);
    expect(res.body.contribution.currentDraftRevision.version).toBe(1);
    expect(res.body.contribution.authorId._id).toBe(volunteer1UserId);
  });

  it('DENIES suspended user from accessing or initializing draft (denied case)', async () => {
    const res = await request(app)
      .get(`/api/v1/sections/${testSectionId}/contributions`)
      .set('Authorization', `Bearer ${suspendedToken}`);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('ACCOUNT_SUSPENDED');
  });

  it('allows volunteer to save draft updates and verifies plain text indexing', async () => {
    const getRes = await request(app)
      .get(`/api/v1/sections/${testSectionId}/contributions`)
      .set('Authorization', `Bearer ${volunteer1Token}`);

    const contributionId = getRes.body.contribution._id;
    const currentVersion = getRes.body.contribution.currentDraftRevision.version;

    const newContent = {
      type: 'doc',
      content: [
        {
          type: 'heading',
          attrs: { level: 2 },
          content: [{ type: 'text', text: 'Updated Chapter Overview' }]
        },
        {
          type: 'paragraph',
          content: [{ type: 'text', text: 'This chapter introduces key concepts clearly.' }]
        }
      ]
    };

    const patchRes = await request(app)
      .patch(`/api/v1/contributions/${contributionId}`)
      .set('Authorization', `Bearer ${volunteer1Token}`)
      .send({
        baseVersion: currentVersion,
        contentJson: newContent
      });

    expect(patchRes.status).toBe(200);
    expect(patchRes.body.message).toContain('Draft saved');
    expect(patchRes.body.revision.version).toBe(1);
    expect(patchRes.body.revision.plainTextIndex).toContain('Updated Chapter Overview');
  });

  it('allows another active volunteer to collaboratively edit the draft and records collaborator', async () => {
    // Alice creates draft
    const getRes = await request(app)
      .get(`/api/v1/sections/${testSectionId}/contributions`)
      .set('Authorization', `Bearer ${volunteer1Token}`);

    const contributionId = getRes.body.contribution._id;

    // Bob collaboratively edits
    const bobContent = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [{ type: 'text', text: 'Bob added insights on common student misconceptions.' }]
        }
      ]
    };

    const patchRes = await request(app)
      .patch(`/api/v1/contributions/${contributionId}`)
      .set('Authorization', `Bearer ${volunteer2Token}`)
      .send({
        baseVersion: 1,
        contentJson: bobContent
      });

    expect(patchRes.status).toBe(200);

    // Verify Bob is added to collaboratorIds
    const updatedContrib = await Contribution.findById(contributionId);
    expect(updatedContrib.collaboratorIds.map(String)).toContain(volunteer2UserId);
  });

  it('detects stale revision write and returns REVISION_CONFLICT 409 (optimistic concurrency)', async () => {
    const getRes = await request(app)
      .get(`/api/v1/sections/${testSectionId}/contributions`)
      .set('Authorization', `Bearer ${volunteer1Token}`);

    const contributionId = getRes.body.contribution._id;

    // Save with outdated baseVersion (e.g. 999)
    const staleRes = await request(app)
      .patch(`/api/v1/contributions/${contributionId}`)
      .set('Authorization', `Bearer ${volunteer1Token}`)
      .send({
        baseVersion: 999, // Mismatched version
        contentJson: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'stale overwrite' }] }] }
      });

    expect(staleRes.status).toBe(409);
    expect(staleRes.body.error.code).toBe('REVISION_CONFLICT');
    expect(staleRes.body.error.message).toContain('changed since you opened it');
  });

  it('freezes revision snapshot on submit and locks editing under review', async () => {
    const getRes = await request(app)
      .get(`/api/v1/sections/${testSectionId}/contributions`)
      .set('Authorization', `Bearer ${volunteer1Token}`);

    const contributionId = getRes.body.contribution._id;

    // Submit for review
    const submitRes = await request(app)
      .post(`/api/v1/contributions/${contributionId}/submit`)
      .set('Authorization', `Bearer ${volunteer1Token}`);

    expect(submitRes.status).toBe(200);
    expect(submitRes.body.contribution.workflowStatus).toBe(WORKFLOW_STATUS.SUBMITTED);
    expect(submitRes.body.submittedRevision.isImmutable).toBe(true);
    expect(submitRes.body.submittedRevision.submittedAt).toBeDefined();

    // Invariant: Trying to edit submitted content while under review must be REJECTED!
    const editRes = await request(app)
      .patch(`/api/v1/contributions/${contributionId}`)
      .set('Authorization', `Bearer ${volunteer1Token}`)
      .send({
        baseVersion: 1,
        contentJson: { type: 'doc', content: [] }
      });

    expect(editRes.status).toBe(403);
    expect(editRes.body.error.code).toBe('FORBIDDEN');
  });
});
