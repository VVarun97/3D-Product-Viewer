import mongoose from 'mongoose';

const vec3Schema = new mongoose.Schema(
  {
    x: { type: Number, required: true },
    y: { type: Number, required: true },
    z: { type: Number, required: true },
  },
  { _id: false }
);

/**
 * Embedded hotspot annotation (1:few, capped at 50 per saved view).
 * Always loaded and persisted together with the viewer configuration.
 */
const hotspotSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, trim: true, maxlength: 64 },
    title: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, default: '', trim: true, maxlength: 400 },
    position: { type: vec3Schema, required: true },
    normal: { type: vec3Schema, default: () => ({ x: 0, y: 1, z: 0 }) },
  },
  { _id: false }
);

const viewerSettingSchema = new mongoose.Schema(
  {
    label: {
      type: String,
      trim: true,
      maxlength: 100,
      default: 'Untitled Preset',
    },
    modelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ModelAsset',
      default: null,
    },
    modelUrl: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '/models/designer-chair.glb',
    },
    modelName: {
      type: String,
      trim: true,
      maxlength: 200,
      default: 'Nord Lounge Chair',
    },
    // Mandatory persisted viewer controls
    backgroundColor: {
      type: String,
      required: true,
      match: /^#[0-9a-fA-F]{6}$/,
      default: '#f1f3f5',
    },
    wireframeMode: {
      type: Boolean,
      required: true,
      default: false,
    },
    // 1:1 embedded material overrides (always read/written with config)
    material: {
      preset: {
        type: String,
        enum: ['original', 'matte-clay', 'glossy-ceramic', 'brushed-steel', 'satin-gold', 'smoked-glass'],
        default: 'original',
      },
      color: {
        type: String,
        match: /^#[0-9a-fA-F]{6}$/,
        default: '#c8b6a6',
      },
      roughness: { type: Number, min: 0, max: 1, default: 0.45 },
      metalness: { type: Number, min: 0, max: 1, default: 0.1 },
    },
    // 1:1 embedded lighting & HDRI environment configuration
    lighting: {
      environment: {
        type: String,
        enum: ['studio', 'sunset', 'daylight', 'showroom', 'custom'],
        default: 'studio',
      },
      ambientIntensity: { type: Number, min: 0, max: 3, default: 0.55 },
      directionalIntensity: { type: Number, min: 0, max: 5, default: 1.65 },
      exposure: { type: Number, min: 0.2, max: 2.5, default: 1.0 },
    },
    camera: {
      position: { type: vec3Schema, default: null },
      target: { type: vec3Schema, default: null },
    },
    autoRotate: { type: Boolean, default: false },
    showGrid: { type: Boolean, default: true },
    hotspots: {
      type: [hotspotSchema],
      default: [],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length <= 50,
        message: 'A viewer configuration can contain at most 50 hotspots.',
      },
    },
    // Explicit timestamp field requested by assignment specification alongside createdAt/updatedAt
    savedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Primary access pattern: fetch recent configurations sorted newest-first
viewerSettingSchema.index({ createdAt: -1 });
viewerSettingSchema.index({ modelUrl: 1, createdAt: -1 });

export const ViewerSetting = mongoose.model('ViewerSetting', viewerSettingSchema);
