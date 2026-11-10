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
import { Review } from '../src/modules/reviews/reviewModel.js';
import { WORKFLOW_STATUS } from '../../shared/constants/workflow.js';

describe('Admin Review Workflow API Integration Tests', () => {
  const TEST_MONGO_URI = 'mongodb://localhost:27017/teach_guide_test_reviews';
  let adminToken;
  let volunteerToken;
  let otherVolunteerToken;
  let testSectionId;
  let contributionId;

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
    await Review.deleteMany({});

    // Register admin
    const adminRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Review Admin',
        email: 'admin@reviewtest.org',
        password: 'AdminPassword123!'
      });
    adminToken = adminRes.body.token;

    // Register volunteer author
    const volRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Teacher Author',
        email: 'author@reviewtest.org',
        password: 'AuthorPassword123!'
      });
    volunteerToken = volRes.body.token;

    // Register second volunteer
    const vol2Res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Reader Volunteer',
        email: 'reader@reviewtest.org',
        password: 'ReaderPassword123!'
      });
    otherVolunteerToken = vol2Res.body.token;

    // Seed pilot
    await request(app)
      .post('/api/v1/subjects/seed/grade10')
      .set('Authorization', `Bearer ${adminToken}`);

    const sec = await Section.findOne({ sectionType: 'chapter_overview' });
    testSectionId = sec._id;

    // In Common Collaboration, volunteer initializes draft directly without assignment
    const getRes = await request(app)
      .get(`/api/v1/sections/${testSectionId}/contributions`)
      .set('Authorization', `Bearer ${volunteerToken}`);
    contributionId = getRes.body.contribution._id;

    // Author saves content and submits
    await request(app)
      .patch(`/api/v1/contributions/${contributionId}`)
      .set('Authorization', `Bearer ${volunteerToken}`)
      .send({
        baseVersion: 1,
        contentJson: {
          type: 'doc',
          content: [
            {
              type: 'paragraph',
              content: [{ type: 'text', text: 'Quality chapter content ready for review' }]
            }
          ]
        }
      });

    await request(app)
      .post(`/api/v1/contributions/${contributionId}/submit`)
      .set('Authorization', `Bearer ${volunteerToken}`);
  });

  it('allows admin to view review queue and DENIES volunteers (denied case)', async () => {
    // Admin access
    const adminRes = await request(app)
      .get('/api/v1/reviews/queue')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(adminRes.status).toBe(200);
    expect(adminRes.body.queue.length).toBe(1);
    expect(adminRes.body.queue[0]._id).toBe(contributionId);

    // Volunteer access denied
    const volRes = await request(app)
      .get('/api/v1/reviews/queue')
      .set('Authorization', `Bearer ${volunteerToken}`);

    expect(volRes.status).toBe(403);
    expect(volRes.body.error.code).toBe('FORBIDDEN');
  });

  it('DENIES volunteers from approving official content (non-negotiable invariant)', async () => {
    const res = await request(app)
      .post(`/api/v1/contributions/${contributionId}/approve`)
      .set('Authorization', `Bearer ${volunteerToken}`)
      .send({ comments: 'Volunteer trying to approve' });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('handles request changes -> author revises -> author resubmits lifecycle', async () => {
    // 1. Admin requests changes
    const reqRes = await request(app)
      .post(`/api/v1/contributions/${contributionId}/request-changes`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ comments: 'Please add more examples of real-life applications.' });

    expect(reqRes.status).toBe(200);
    expect(reqRes.body.contribution.workflowStatus).toBe(WORKFLOW_STATUS.CHANGES_REQUESTED);

    // 2. Author revises draft (creates new draft revision increment)
    const patchRes = await request(app)
      .patch(`/api/v1/contributions/${contributionId}`)
      .set('Authorization', `Bearer ${volunteerToken}`)
      .send({
        baseVersion: 1,
        contentJson: {
          type: 'doc',
          content: [
            {
              type: 'paragraph',
              content: [{ type: 'text', text: 'Added 3 real-world math applications.' }]
            }
          ]
        }
      });

    expect(patchRes.status).toBe(200);
    expect(patchRes.body.revision.version).toBe(2);

    // 3. Author resubmits version 2
    const resubmitRes = await request(app)
      .post(`/api/v1/contributions/${contributionId}/submit`)
      .set('Authorization', `Bearer ${volunteerToken}`);

    expect(resubmitRes.status).toBe(200);
    expect(resubmitRes.body.contribution.workflowStatus).toBe(WORKFLOW_STATUS.SUBMITTED);
  });

  it('allows admin to approve submitted revision and makes it official approved content', async () => {
    // Admin approves
    const approveRes = await request(app)
      .post(`/api/v1/contributions/${contributionId}/approve`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ comments: 'Meets curriculum guidelines perfectly.' });

    expect(approveRes.status).toBe(200);
    expect(approveRes.body.contribution.workflowStatus).toBe(WORKFLOW_STATUS.APPROVED);
    expect(approveRes.body.contribution.currentApprovedRevision).toBeDefined();

    // After approval, any active registered volunteer can view the approved content
    const postApprovalRes = await request(app)
      .get(`/api/v1/sections/${testSectionId}/contributions`)
      .set('Authorization', `Bearer ${otherVolunteerToken}`);

    expect(postApprovalRes.status).toBe(200);
    expect(postApprovalRes.body.contribution.currentApprovedRevision).toBeDefined();
    expect(postApprovalRes.body.canEdit).toBe(true);
  });
});
