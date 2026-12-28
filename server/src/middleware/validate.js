import mongoose from 'mongoose';
import { isDatabaseConnected } from '../config/db.js';

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export function requireDatabase(_req, res, next) {
  if (!isDatabaseConnected()) {
    return res.status(503).json({
      error: 'Database unavailable',
      message:
        'MongoDB is not connected. Set a valid MONGODB_URI in server/.env and restart the server.',
    });
  }
  next();
}

export function validateObjectId(paramName = 'id') {
  return (req, res, next) => {
    const value = req.params[paramName];
    if (!mongoose.Types.ObjectId.isValid(value)) {
      return res.status(400).json({
        error: 'Invalid identifier',
        message: `Parameter "${paramName}" must be a valid MongoDB ObjectId.`,
      });
    }
    next();
  };
}

export function validateViewerSettingPayload(req, res, next) {
  const body = req.body ?? {};
  const errors = [];

  if (typeof body.backgroundColor !== 'string' || !HEX_COLOR_RE.test(body.backgroundColor)) {
    errors.push('backgroundColor must be a valid 6-digit hex color (e.g. #f1f3f5).');
  }

  if (typeof body.wireframeMode !== 'boolean') {
    errors.push('wireframeMode must be a boolean.');
  }

  if (body.modelId !== undefined && body.modelId !== null && body.modelId !== '') {
    if (!mongoose.Types.ObjectId.isValid(body.modelId)) {
      errors.push('modelId must be a valid ObjectId or null.');
    }
  }

  if (body.hotspots !== undefined) {
    if (!Array.isArray(body.hotspots)) {
      errors.push('hotspots must be an array.');
    } else if (body.hotspots.length > 50) {
      errors.push('hotspots cannot exceed 50 items.');
    } else {
      body.hotspots.forEach((h, idx) => {
        if (!h || typeof h.title !== 'string' || !h.title.trim()) {
          errors.push(`hotspots[${idx}].title is required.`);
        }
        const p = h?.position;
        if (
          !p ||
          !Number.isFinite(Number(p.x)) ||
          !Number.isFinite(Number(p.y)) ||
          !Number.isFinite(Number(p.z))
        ) {
          errors.push(`hotspots[${idx}].position must have numeric x, y, z coordinates.`);
        }
      });
    }
  }

  if (body.material?.color && !HEX_COLOR_RE.test(body.material.color)) {
    errors.push('material.color must be a valid 6-digit hex color.');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors,
    });
  }

  next();
}
