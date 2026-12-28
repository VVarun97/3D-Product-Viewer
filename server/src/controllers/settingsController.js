import { ViewerSetting } from '../models/ViewerSetting.js';

function serializeSetting(doc) {
  return {
    id: doc._id,
    label: doc.label,
    modelId: doc.modelId,
    modelUrl: doc.modelUrl,
    modelName: doc.modelName,
    backgroundColor: doc.backgroundColor,
    wireframeMode: doc.wireframeMode,
    material: doc.material,
    lighting: doc.lighting,
    camera: doc.camera,
    autoRotate: doc.autoRotate,
    showGrid: doc.showGrid,
    hotspots: doc.hotspots || [],
    savedAt: doc.savedAt,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

/**
 * POST /api/settings
 * Saves viewer configuration (backgroundColor, wireframeMode, timestamp,
 * plus optional material/lighting/camera/hotspots state) to MongoDB.
 */
export async function createSetting(req, res, next) {
  try {
    const {
      label,
      modelId,
      modelUrl,
      modelName,
      backgroundColor,
      wireframeMode,
      material,
      lighting,
      camera,
      autoRotate,
      showGrid,
      hotspots,
    } = req.body;

    const now = new Date();
    const setting = await ViewerSetting.create({
      label: typeof label === 'string' && label.trim() ? label.trim() : `Preset ${now.toLocaleTimeString()}`,
      modelId: modelId || null,
      modelUrl: typeof modelUrl === 'string' && modelUrl.trim() ? modelUrl.trim() : '/models/designer-chair.glb',
      modelName: typeof modelName === 'string' && modelName.trim() ? modelName.trim() : '3D Product',
      backgroundColor,
      wireframeMode,
      material: material
        ? {
            preset: material.preset,
            color: material.color,
            roughness: material.roughness,
            metalness: material.metalness,
          }
        : undefined,
      lighting: lighting
        ? {
            environment: lighting.environment,
            ambientIntensity: lighting.ambientIntensity,
            directionalIntensity: lighting.directionalIntensity,
            exposure: lighting.exposure,
          }
        : undefined,
      camera: camera?.position && camera?.target ? camera : undefined,
      autoRotate: Boolean(autoRotate),
      showGrid: showGrid !== undefined ? Boolean(showGrid) : true,
      hotspots: Array.isArray(hotspots)
        ? hotspots.map((h) => ({
            id: String(h.id || Math.random().toString(36).slice(2, 10)),
            title: String(h.title).trim(),
            description: String(h.description || '').trim(),
            position: {
              x: Number(h.position.x),
              y: Number(h.position.y),
              z: Number(h.position.z),
            },
            normal: h.normal
              ? {
                  x: Number(h.normal.x),
                  y: Number(h.normal.y),
                  z: Number(h.normal.z),
                }
              : { x: 0, y: 1, z: 0 },
          }))
        : [],
      savedAt: now,
    });

    return res.status(201).json({
      message: 'Viewer settings saved successfully.',
      setting: serializeSetting(setting),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/settings
 * Fetches saved viewer configurations from MongoDB sorted newest-first.
 */
export async function listSettings(req, res, next) {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);
    const filter = {};
    if (typeof req.query.modelUrl === 'string' && req.query.modelUrl.trim()) {
      filter.modelUrl = req.query.modelUrl.trim();
    }

    const docs = await ViewerSetting.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    const settings = docs.map(serializeSetting);
    return res.json({ count: settings.length, settings });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/settings/:id
 */
export async function getSettingById(req, res, next) {
  try {
    const doc = await ViewerSetting.findById(req.params.id).lean();
    if (!doc) {
      return res.status(404).json({
        error: 'Not found',
        message: 'Viewer configuration not found.',
      });
    }
    return res.json({ setting: serializeSetting(doc) });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/settings/:id
 */
export async function deleteSetting(req, res, next) {
  try {
    const doc = await ViewerSetting.findByIdAndDelete(req.params.id).lean();
    if (!doc) {
      return res.status(404).json({
        error: 'Not found',
        message: 'Viewer configuration not found.',
      });
    }
    return res.json({
      message: 'Viewer configuration deleted successfully.',
      id: req.params.id,
    });
  } catch (err) {
    next(err);
  }
}
