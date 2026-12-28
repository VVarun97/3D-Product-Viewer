import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { env } from '../config/env.js';

// Ensure uploads directory exists on boot
fs.mkdirSync(env.uploadsDir, { recursive: true });

const ALLOWED_EXTENSIONS = new Set(['.glb', '.gltf']);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, env.uploadsDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const base = path
      .basename(file.originalname, ext)
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'model';
    const uniqueId = crypto.randomUUID().slice(0, 8);
    cb(null, `${base}-${Date.now()}-${uniqueId}${ext}`);
  },
});

const fileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    const err = new Error('Invalid file type. Only .glb and .gltf 3D models are allowed.');
    err.statusCode = 400;
    return cb(err, false);
  }
  cb(null, true);
};

export const uploadModelFile = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: env.maxUploadSizeBytes,
    files: 1,
  },
});
