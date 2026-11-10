import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from project root or server dir
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config();

export const config = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '4000', 10),
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  mongoUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/teach_guide',
  jwtSecret: process.env.JWT_SECRET || process.env.SESSION_SECRET || 'teach-guide-super-secret-dev-key-never-use-in-prod-12345!',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  storageProvider: process.env.STORAGE_PROVIDER || 'local',
  storageBucket: process.env.STORAGE_BUCKET || 'teach-guide-assets',
  localStorageDir: process.env.STORAGE_LOCAL_DIR || path.resolve(__dirname, '../../uploads'),
  exportTempDir: process.env.EXPORT_TEMP_DIR || path.resolve(__dirname, '../../tmp/exports'),
  maxUploadBytes: parseInt(process.env.MAX_UPLOAD_BYTES || '10485760', 10), // 10MB
  maxExportChapters: parseInt(process.env.MAX_EXPORT_CHAPTERS || '100', 10)
};
