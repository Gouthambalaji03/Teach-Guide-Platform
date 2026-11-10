import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { config } from '../../config/env.js';

// Ensure storage directories exist
export function initStorage() {
  if (!fs.existsSync(config.localStorageDir)) {
    fs.mkdirSync(config.localStorageDir, { recursive: true });
  }
  if (!fs.existsSync(config.exportTempDir)) {
    fs.mkdirSync(config.exportTempDir, { recursive: true });
  }
}

initStorage();

export async function storeFile(fileBuffer, originalFilename, mimeType) {
  const ext = path.extname(originalFilename).toLowerCase() || '.bin';
  const storageKey = `${uuidv4()}${ext}`;
  const filePath = path.join(config.localStorageDir, storageKey);

  await fs.promises.writeFile(filePath, fileBuffer);

  return {
    storageKey,
    filePath,
    sizeBytes: fileBuffer.length
  };
}

export async function getFileStream(storageKey) {
  // Prevent directory traversal attacks
  const safeFilename = path.basename(storageKey);
  const filePath = path.join(config.localStorageDir, safeFilename);

  if (!fs.existsSync(filePath)) {
    return null;
  }

  return {
    stream: fs.createReadStream(filePath),
    filePath,
    size: (await fs.promises.stat(filePath)).size
  };
}

export async function deleteStoredFile(storageKey) {
  const safeFilename = path.basename(storageKey);
  const filePath = path.join(config.localStorageDir, safeFilename);
  if (fs.existsSync(filePath)) {
    await fs.promises.unlink(filePath);
  }
}
