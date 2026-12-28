import mongoose from 'mongoose';

/**
 * Connects to MongoDB using Mongoose with explicit pool and timeout settings.
 *
 * Assumptions (single-instance Express API on Render / local dev connecting to
 * MongoDB Atlas M0 free tier or standalone mongod, moderate demo traffic):
 * - maxPoolSize: 10 keeps server RAM and Atlas M0 connection usage modest (~1 MB/conn)
 *   while handling concurrent uploads and config fetches comfortably.
 * - minPoolSize: 1 avoids cold-connection latency for the first request after idle periods
 *   without tying up unnecessary idle connections.
 * - serverSelectionTimeoutMS: 5000 fails fast when URI/network is unreachable.
 * - socketTimeoutMS: 30000 prevents hung queries from holding pool slots indefinitely.
 * - maxIdleTimeMS: 60000 prunes burst connections after 1 minute of inactivity.
 */
export async function connectDatabase(mongoUri) {
  if (!mongoUri) {
    console.warn(
      '[MongoDB] MONGODB_URI is not set. Server will run in degraded mode (DB routes return 503). ' +
        'Copy server/.env.example to server/.env and set MONGODB_URI.'
    );
    return false;
  }

  mongoose.connection.on('connected', () => {
    console.log(`[MongoDB] Connected to ${mongoose.connection.host}/${mongoose.connection.name}`);
  });

  mongoose.connection.on('error', (err) => {
    console.error('[MongoDB] Connection error:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[MongoDB] Disconnected.');
  });

  try {
    await mongoose.connect(mongoUri, {
      maxPoolSize: 10,
      minPoolSize: 1,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 30000,
      maxIdleTimeMS: 60000,
    });
    return true;
  } catch (err) {
    console.error(`[MongoDB] Initial connection failed: ${err.message}`);
    return false;
  }
}

export function getDatabaseState() {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return states[mongoose.connection.readyState] || 'unknown';
}

export function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
