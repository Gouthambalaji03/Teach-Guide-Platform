import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { User } from '../src/modules/users/userModel.js';
import { Media } from '../src/modules/media/mediaModel.js';

describe('Media Storage API Integration Tests', () => {
  const TEST_MONGO_URI = 'mongodb://localhost:27017/teach_guide_test_media';
  let token;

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
    await Media.deleteMany({});

    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Media Volunteer',
        email: 'media@teachguide.org',
        password: 'Password123!'
      });
    token = res.body.token;
  });

  it('allows authenticated volunteer to upload an image file', async () => {
    // 1x1 transparent PNG buffer
    const pngBuffer = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
      'base64'
    );

    const res = await request(app)
      .post('/api/v1/media/upload')
      .set('Authorization', `Bearer ${token}`)
      .attach('file', pngBuffer, 'diagram.png')
      .field('altText', 'Cartesian plane diagram')
      .field('caption', 'Figure 1: Relations mapping');

    expect(res.status).toBe(201);
    expect(res.body.media).toBeDefined();
    expect(res.body.media.storageKey).toBeDefined();
    expect(res.body.media.originalFilename).toBe('diagram.png');
    expect(res.body.media.mimeType).toBe('image/png');
    expect(res.body.media.altText).toBe('Cartesian plane diagram');
    expect(res.body.media.url).toContain('/api/v1/media/file/');
  });

  it('allows authenticated user to stream uploaded media file and denies unauthenticated', async () => {
    const pngBuffer = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
      'base64'
    );

    const uploadRes = await request(app)
      .post('/api/v1/media/upload')
      .set('Authorization', `Bearer ${token}`)
      .attach('file', pngBuffer, 'test.png');

    const storageKey = uploadRes.body.media.storageKey;

    // Authenticated access
    const getRes = await request(app)
      .get(`/api/v1/media/file/${storageKey}`)
      .set('Authorization', `Bearer ${token}`);

    expect(getRes.status).toBe(200);
    expect(getRes.headers['content-type']).toBe('image/png');

    // Unauthenticated access
    const unauthRes = await request(app).get(`/api/v1/media/file/${storageKey}`);
    expect(unauthRes.status).toBe(401);
    expect(unauthRes.body.error.code).toBe('AUTH_REQUIRED');
  });

  it('rejects unsupported file mime types (e.g. text/plain)', async () => {
    const textBuffer = Buffer.from('console.log("malicious code");');

    const res = await request(app)
      .post('/api/v1/media/upload')
      .set('Authorization', `Bearer ${token}`)
      .attach('file', textBuffer, 'script.txt');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_FILE_TYPE');
  });
});
