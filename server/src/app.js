import path from 'node:path';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import morgan from 'morgan';
import { getDatabaseState } from './config/db.js';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import modelRoutes from './routes/modelRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  // Security headers configured to allow cross-origin loading of GLB/GLTF assets
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  // Strict CORS allowlist driven by CLIENT_ORIGINS env variable
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (env.clientOrigins.includes('*') || env.clientOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error(`Origin ${origin} is not allowed by CORS policy.`));
      },
      methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  if (env.nodeEnv !== 'test') {
    app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));
  }

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false }));

  // Basic rate limiting for public demo safety
  app.use(
    '/api',
    rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 300,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: 'Too many requests', message: 'Please slow down and try again shortly.' },
    })
  );

  // Static serving for uploaded .glb / .gltf models with proper MIME types
  app.use(
    '/uploads',
    express.static(env.uploadsDir, {
      setHeaders(res, filePath) {
        const ext = path.extname(filePath).toLowerCase();
        if (ext === '.glb') {
          res.setHeader('Content-Type', 'model/gltf-binary');
        } else if (ext === '.gltf') {
          res.setHeader('Content-Type', 'model/gltf+json');
        }
        res.setHeader('Cache-Control', 'public, max-age=86400');
      },
    })
  );

  // Health & readiness endpoint
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'aura3d-product-viewer-api',
      database: getDatabaseState(),
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  // Feature routes
  app.use('/api/models', modelRoutes);
  app.use('/api/settings', settingsRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
