import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { User } from '../src/modules/users/userModel.js';
import { ROLES, ACCOUNT_STATUS } from '../../shared/constants/roles.js';

describe('Auth API Integration Tests', () => {
  const TEST_MONGO_URI = 'mongodb://localhost:27017/teach_guide_test_auth';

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
  });

  describe('POST /api/v1/auth/register', () => {
    it('bootstraps the first registered user as an ADMIN', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'First Admin User',
          email: 'admin@teachguide.org',
          password: 'Password123!',
          centreId: 'Central Office'
        });

      expect(res.status).toBe(201);
      expect(res.body.user).toBeDefined();
      expect(res.body.user.email).toBe('admin@teachguide.org');
      expect(res.body.user.role).toBe(ROLES.ADMIN);
      expect(res.body.user.accountStatus).toBe(ACCOUNT_STATUS.ACTIVE);
      expect(res.body.user.passwordHash).toBeUndefined();
      expect(res.body.token).toBeDefined();
    });

    it('registers subsequent users as VOLUNTEER by default', async () => {
      // Create first user (admin)
      await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'Super Admin',
          email: 'admin@teachguide.org',
          password: 'Password123!'
        });

      // Second user
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'Volunteer Contributor',
          email: 'volunteer@teachguide.org',
          password: 'Password123!',
          centreId: 'North Centre'
        });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe(ROLES.VOLUNTEER);
      expect(res.body.user.email).toBe('volunteer@teachguide.org');
      expect(res.body.token).toBeDefined();
    });

    it('rejects registration with duplicate email address', async () => {
      await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'User One',
          email: 'duplicate@teachguide.org',
          password: 'Password123!'
        });

      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'User Two',
          email: 'duplicate@teachguide.org',
          password: 'Password456!'
        });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EMAIL_EXISTS');
    });

    it('rejects registration with short password', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'Short Password User',
          email: 'short@teachguide.org',
          password: '123'
        });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('prevents a public registration request from self-assigning the admin role', async () => {
      // First user (admin bootstrap)
      await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'First Admin',
          email: 'firstadmin@teachguide.org',
          password: 'Password123!'
        });

      // Public user attempts to pass requestedRole: 'admin'
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'Hacker User',
          email: 'hacker@teachguide.org',
          password: 'Password123!',
          requestedRole: 'admin'
        });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe(ROLES.VOLUNTEER); // strictly assigned VOLUNTEER
    });

    it('allows registration as ADMIN when providing valid admin registration code', async () => {
      // First user (admin bootstrap)
      await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'First Admin',
          email: 'firstadmin@teachguide.org',
          password: 'Password123!'
        });

      // Subsequent user with valid admin registration code
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'Second Admin',
          email: 'secondadmin@teachguide.org',
          password: 'Password123!',
          requestedRole: 'admin',
          adminCode: 'TEACH_ADMIN_2026'
        });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe(ROLES.ADMIN);
    });

    it('rejects registration with 403 when providing invalid admin registration code', async () => {
      // First user (admin bootstrap)
      await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'First Admin',
          email: 'firstadmin@teachguide.org',
          password: 'Password123!'
        });

      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'Invalid Code Admin',
          email: 'invalidcode@teachguide.org',
          password: 'Password123!',
          requestedRole: 'admin',
          adminCode: 'WRONG_CODE'
        });

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('INVALID_ADMIN_CODE');
    });
  });

  describe('POST /api/v1/auth/login', () => {
    beforeEach(async () => {
      await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'Login User',
          email: 'login@teachguide.org',
          password: 'CorrectPassword123!'
        });
    });

    it('logs in successfully with correct credentials', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'login@teachguide.org',
          password: 'CorrectPassword123!'
        });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeDefined();
      expect(res.body.user.email).toBe('login@teachguide.org');
    });

    it('rejects login with wrong password', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'login@teachguide.org',
          password: 'WrongPassword!'
        });

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
    });

    it('rejects login for non-existent email', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'doesnotexist@teachguide.org',
          password: 'AnyPassword!'
        });

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
    });

    it('rejects access if account status is suspended', async () => {
      await User.updateOne(
        { email: 'login@teachguide.org' },
        { accountStatus: ACCOUNT_STATUS.SUSPENDED }
      );

      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'login@teachguide.org',
          password: 'CorrectPassword123!'
        });

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('ACCOUNT_SUSPENDED');
    });
  });

  describe('GET /api/v1/auth/me', () => {
    it('retrieves profile for authenticated user and denies unauthenticated', async () => {
      const regRes = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'Session User',
          email: 'session@teachguide.org',
          password: 'Password123!'
        });

      const token = regRes.body.token;

      // Authenticated
      const meRes = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(meRes.status).toBe(200);
      expect(meRes.body.user.email).toBe('session@teachguide.org');

      // Unauthenticated
      const unauthRes = await request(app).get('/api/v1/auth/me');
      expect(unauthRes.status).toBe(401);
      expect(unauthRes.body.error.code).toBe('AUTH_REQUIRED');
    });
  });

  describe('Admin User & Status Management API', () => {
    let adminToken;
    let volunteerToken;
    let volunteerId;

    beforeEach(async () => {
      // 1. Admin
      const adminRes = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'Super Admin',
          email: 'admin@management.org',
          password: 'Password123!'
        });
      adminToken = adminRes.body.token;

      // 2. Volunteer
      const volRes = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'Volunteer One',
          email: 'vol@management.org',
          password: 'Password123!'
        });
      volunteerToken = volRes.body.token;
      volunteerId = volRes.body.user._id;
    });

    it('allows admin to list registered volunteers and denies regular volunteers (denied case)', async () => {
      const adminRes = await request(app)
        .get('/api/v1/users')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(adminRes.status).toBe(200);
      expect(adminRes.body.users.length).toBe(2);

      const volRes = await request(app)
        .get('/api/v1/users')
        .set('Authorization', `Bearer ${volunteerToken}`);

      expect(volRes.status).toBe(403);
      expect(volRes.body.error.code).toBe('FORBIDDEN');
    });

    it('allows admin to suspend and reactivate a volunteer account', async () => {
      // Suspend
      const suspendRes = await request(app)
        .patch(`/api/v1/users/${volunteerId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: ACCOUNT_STATUS.SUSPENDED });

      expect(suspendRes.status).toBe(200);
      expect(suspendRes.body.user.accountStatus).toBe(ACCOUNT_STATUS.SUSPENDED);

      // Reactivate
      const activeRes = await request(app)
        .patch(`/api/v1/users/${volunteerId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: ACCOUNT_STATUS.ACTIVE });

      expect(activeRes.status).toBe(200);
      expect(activeRes.body.user.accountStatus).toBe(ACCOUNT_STATUS.ACTIVE);
    });

    it('allows admin to promote volunteer to admin', async () => {
      const promoteRes = await request(app)
        .patch(`/api/v1/users/${volunteerId}/role`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ role: ROLES.ADMIN });

      expect(promoteRes.status).toBe(200);
      expect(promoteRes.body.user.role).toBe(ROLES.ADMIN);
    });
  });
});
