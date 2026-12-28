import multer from 'multer';
import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: 'Not found',
    message: `Route ${req.method} ${req.originalUrl} does not exist.`,
  });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      const limitMb = Math.round(env.maxUploadSizeBytes / (1024 * 1024));
      return res.status(413).json({
        error: 'File too large',
        message: `Uploaded model exceeds the ${limitMb} MB size limit.`,
      });
    }
    return res.status(400).json({
      error: 'Upload error',
      message: err.message,
    });
  }

  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      error: 'Validation failed',
      details,
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      error: 'Invalid parameter',
      message: `Invalid value for ${err.path}.`,
    });
  }

  const statusCode = err.statusCode || 500;
  if (statusCode >= 500) {
    console.error('[Server Error]', err);
  }

  return res.status(statusCode).json({
    error: statusCode >= 500 ? 'Internal server error' : 'Request error',
    message: statusCode >= 500 && env.nodeEnv === 'production'
      ? 'An unexpected error occurred.'
      : err.message || 'An unexpected error occurred.',
  });
}
