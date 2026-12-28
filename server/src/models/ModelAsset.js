import mongoose from 'mongoose';

/**
 * Stores metadata for uploaded 3D model binaries (.glb / .gltf).
 * Binary payloads remain on local disk (or object storage in production) to
 * avoid hitting MongoDB's 16 MB document limit and keep list queries lightweight.
 */
const modelAssetSchema = new mongoose.Schema(
  {
    originalName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    storedName: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    url: {
      type: String,
      required: true,
      trim: true,
    },
    extension: {
      type: String,
      required: true,
      enum: ['.glb', '.gltf'],
    },
    mimeType: {
      type: String,
      required: true,
    },
    sizeBytes: {
      type: Number,
      required: true,
      min: 1,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Supports reverse-chronological listing in GET /api/models
modelAssetSchema.index({ createdAt: -1 });

export const ModelAsset = mongoose.model('ModelAsset', modelAssetSchema);
