import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../config/env.js';
import { isDatabaseConnected } from '../config/db.js';
import { ModelAsset } from '../models/ModelAsset.js';

function buildFileUrl(req, filename) {
  const baseUrl = env.publicBaseUrl || `${req.protocol}://${req.get('host')}`;
  return `${baseUrl}/uploads/${encodeURIComponent(filename)}`;
}

/**
 * POST /api/models/upload
 * Accepts multipart/form-data with field name "model" (.glb or .gltf).
 * Persists the binary locally under server/uploads/ and records metadata in MongoDB when connected.
 */
export async function uploadModel(req, res, next) {
  if (!req.file) {
    return res.status(400).json({
      error: 'Missing file',
      message: 'Please attach a .glb or .gltf file under the "model" field.',
    });
  }

  const ext = path.extname(req.file.originalname).toLowerCase();
  const mimeType = ext === '.glb' ? 'model/gltf-binary' : 'model/gltf+json';
  const fileUrl = buildFileUrl(req, req.file.filename);
  const relativePath = `/uploads/${encodeURIComponent(req.file.filename)}`;

  try {
    let record = null;

    if (isDatabaseConnected()) {
      record = await ModelAsset.create({
        originalName: req.file.originalname,
        storedName: req.file.filename,
        url: fileUrl,
        extension: ext,
        mimeType,
        sizeBytes: req.file.size,
      });
    }

    return res.status(201).json({
      message: 'Model uploaded successfully.',
      fileUrl,
      relativePath,
      persistedInDb: Boolean(record),
      model: record
        ? {
            id: record._id,
            originalName: record.originalName,
            storedName: record.storedName,
            url: record.url,
            relativePath,
            extension: record.extension,
            mimeType: record.mimeType,
            sizeBytes: record.sizeBytes,
            createdAt: record.createdAt,
          }
        : {
            id: null,
            originalName: req.file.originalname,
            storedName: req.file.filename,
            url: fileUrl,
            relativePath,
            extension: ext,
            mimeType,
            sizeBytes: req.file.size,
            createdAt: new Date().toISOString(),
          },
    });
  } catch (err) {
    // Clean up orphaned file on disk if database insert fails
    await fs.unlink(req.file.path).catch(() => {});
    next(err);
  }
}

/**
 * GET /api/models
 * Lists uploaded 3D model metadata from MongoDB (newest first).
 */
export async function listModels(req, res, next) {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);
    const models = await ModelAsset.find()
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    const formatted = models.map((m) => ({
      id: m._id,
      originalName: m.originalName,
      storedName: m.storedName,
      url: m.url,
      relativePath: `/uploads/${encodeURIComponent(m.storedName)}`,
      extension: m.extension,
      mimeType: m.mimeType,
      sizeBytes: m.sizeBytes,
      createdAt: m.createdAt,
    }));

    return res.json({ count: formatted.length, models: formatted });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/models/:id
 */
export async function getModelById(req, res, next) {
  try {
    const model = await ModelAsset.findById(req.params.id).lean();
    if (!model) {
      return res.status(404).json({ error: 'Not found', message: 'Model asset not found.' });
    }
    return res.json({
      id: model._id,
      originalName: model.originalName,
      storedName: model.storedName,
      url: model.url,
      relativePath: `/uploads/${encodeURIComponent(model.storedName)}`,
      extension: model.extension,
      mimeType: model.mimeType,
      sizeBytes: model.sizeBytes,
      createdAt: model.createdAt,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/models/:id
 * Removes metadata record from MongoDB and deletes the file from disk.
 */
export async function deleteModel(req, res, next) {
  try {
    const model = await ModelAsset.findByIdAndDelete(req.params.id).lean();
    if (!model) {
      return res.status(404).json({ error: 'Not found', message: 'Model asset not found.' });
    }

    const filePath = path.join(env.uploadsDir, path.basename(model.storedName));
    await fs.unlink(filePath).catch((err) => {
      if (err.code !== 'ENOENT') {
        console.warn(`[Upload Cleanup] Could not delete ${filePath}: ${err.message}`);
      }
    });

    return res.json({ message: 'Model deleted successfully.', id: req.params.id });
  } catch (err) {
    next(err);
  }
}
