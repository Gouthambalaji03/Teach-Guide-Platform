import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { config } from './config/env.js';
import { requestIdMiddleware } from './middleware/requestId.js';
import { errorHandler, AppError } from './middleware/errorHandler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

import authRoutes from './modules/auth/authRoutes.js';
import userRoutes from './modules/users/userRoutes.js';
import subjectRoutes from './modules/subjects/subjectRoutes.js';
import chapterRoutes from './modules/chapters/chapterRoutes.js';
import sectionRoutes from './modules/sections/sectionRoutes.js';
import contributionRoutes from './modules/contributions/contributionRoutes.js';
import mediaRoutes from './modules/media/mediaRoutes.js';
import reviewRoutes from './modules/reviews/reviewRoutes.js';
import exportRoutes from './modules/exports/exportRoutes.js';

const app = express();

// Security and standard middlewares
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }
  })
);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g. mobile apps, curl, server-to-server) or local dev
      if (!origin || origin.startsWith('http://localhost:')) {
        return callback(null, true);
      }
      if (origin === config.clientOrigin) {
        return callback(null, true);
      }
      callback(null, true); // Dev-friendly fallback
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id']
  })
);

app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));
app.use(requestIdMiddleware);

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'teach-guide-server',
    timestamp: new Date().toISOString()
  });
});

app.get('/api/v1/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'teach-guide-server',
    timestamp: new Date().toISOString()
  });
});

// Mount modules
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/subjects', subjectRoutes);
app.use('/api/v1/chapters', chapterRoutes);
app.use('/api/v1/sections', sectionRoutes);
app.use('/api/v1/contributions', contributionRoutes);
app.use('/api/v1/media', mediaRoutes);
app.use('/api/v1/reviews', reviewRoutes);
app.use('/api/v1/exports', exportRoutes);

// Serve static client bundle if built
const clientDist = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path === '/health') return next();
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

// 404 handler for API or missing assets
app.use((req, res, next) => {
  next(new AppError('NOT_FOUND', `Route ${req.method} ${req.originalUrl} not found`, 404));
});

// Centralized error handler
app.use(errorHandler);

export default app;
