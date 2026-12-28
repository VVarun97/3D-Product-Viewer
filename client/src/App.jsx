import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ControlPanel } from './components/ControlPanel.jsx';
import { FloatingToolbar } from './components/FloatingToolbar.jsx';
import { HotspotOverlay } from './components/HotspotOverlay.jsx';
import { ToastContainer } from './components/ToastContainer.jsx';
import { TopBar } from './components/TopBar.jsx';
import { ViewerCanvas } from './components/ViewerCanvas.jsx';
import { DEFAULT_VIEWER_CONFIG, SAMPLE_MODELS } from './constants/models.js';
import { useToasts } from './hooks/useToasts.js';
import {
  checkApiHealth,
  deleteUploadedModel,
  deleteViewerSetting,
  fetchUploadedModels,
  fetchViewerSettings,
  saveViewerSettings,
  uploadModelToServer,
} from './services/api.js';
import { SceneManager } from './three/sceneManager.js';

function isDarkHex(hex) {
  if (!hex || hex.length < 7) return false;
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.35;
}

export default function App() {
  const containerRef = useRef(null);
  const sceneRef = useRef(null);
  const fileInputRef = useRef(null);
  const pinRefs = useRef(new Map());
  const localObjectUrlRef = useRef(null);
  const textureUrlRef = useRef(null);
  const hdrUrlRef = useRef(null);

  const { toasts, addToast, removeToast } = useToasts();

  // Active model state
  const [activeModel, setActiveModel] = useState({
    id: SAMPLE_MODELS[0].id,
    dbId: null,
    name: SAMPLE_MODELS[0].name,
    url: SAMPLE_MODELS[0].url,
  });
  const [modelStats, setModelStats] = useState(null);
  const [isModelLoading, setIsModelLoading] = useState(true);
  const [loadingLabel, setLoadingLabel] = useState('Loading Nord Lounge Chair…');

  // Viewer settings state
  const [backgroundColor, setBackgroundColor] = useState(DEFAULT_VIEWER_CONFIG.backgroundColor);
  const [wireframeMode, setWireframeMode] = useState(DEFAULT_VIEWER_CONFIG.wireframeMode);
  const [autoRotate, setAutoRotate] = useState(DEFAULT_VIEWER_CONFIG.autoRotate);
  const [showGrid, setShowGrid] = useState(DEFAULT_VIEWER_CONFIG.showGrid);
  const [material, setMaterial] = useState(DEFAULT_VIEWER_CONFIG.material);
  const [lighting, setLighting] = useState(DEFAULT_VIEWER_CONFIG.lighting);
  const [hasCustomTexture, setHasCustomTexture] = useState(false);

  // Hotspots state
  const [hotspots, setHotspots] = useState(SAMPLE_MODELS[0].defaultHotspots);
  const [hotspotMode, setHotspotMode] = useState(false);
  const [activeHotspotId, setActiveHotspotId] = useState(null);

  // UI & Backend state
  const [panelOpen, setPanelOpen] = useState(true);
  const [activeTab, setActiveTab] = useState('scene');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const [apiHealth, setApiHealth] = useState(null);
  const [savedConfigs, setSavedConfigs] = useState([]);
  const [uploadedModels, setUploadedModels] = useState([]);
  const [isLoadingSaved, setIsLoadingSaved] = useState(false);
  const [isSavingConfig, setIsSavingConfig] = useState(false);

  const isDark = useMemo(() => isDarkHex(backgroundColor), [backgroundColor]);
  const dbConnected = apiHealth?.database === 'connected';

  // Keep imperative ref in sync for scene manager callbacks
  const addHotspotFromScene = useCallback(
    ({ position, normal }) => {
      const id = `hs-${Date.now().toString(36)}`;
      const nextIndex = hotspots.length + 1;
      const newPin = {
        id,
        title: `Point ${nextIndex}`,
        description: 'Click Edit in the Pins tab to customize this annotation.',
        position,
        normal,
      };
      setHotspots((prev) => [...prev, newPin]);
      setActiveHotspotId(id);
      setHotspotMode(false);
      setActiveTab('hotspots');
      setPanelOpen(true);
      addToast('Hotspot placed on model surface.', 'success', 2600);
    },
    [hotspots.length, addToast]
  );

  const onHotspotPlaceRef = useRef(addHotspotFromScene);
  useEffect(() => {
    onHotspotPlaceRef.current = addHotspotFromScene;
  }, [addHotspotFromScene]);

  // Initialize Three.js SceneManager once
  useEffect(() => {
    if (!containerRef.current) return undefined;

    const manager = new SceneManager(containerRef.current, {
      onHotspotPlace: (data) => onHotspotPlaceRef.current?.(data),
      onHotspotsProject: (projected) => {
        projected.forEach(({ id, x, y, visible }) => {
          const el = pinRefs.current.get(id);
          if (!el) return;
          if (!visible) {
            el.style.opacity = '0';
            el.style.pointerEvents = 'none';
          } else {
            el.style.opacity = '1';
            el.style.pointerEvents = 'auto';
            el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
          }
        });
      },
    });
    sceneRef.current = manager;

    // Load default product model on startup
    manager
      .loadModel(SAMPLE_MODELS[0].url, { resetCamera: true })
      .then((stats) => {
        setModelStats(stats);
      })
      .catch((err) => {
        addToast(`Failed to load default model: ${err.message}`, 'error', 5000);
      })
      .finally(() => {
        setIsModelLoading(false);
      });

    return () => {
      manager.dispose();
      sceneRef.current = null;
      if (localObjectUrlRef.current) URL.revokeObjectURL(localObjectUrlRef.current);
      if (textureUrlRef.current) URL.revokeObjectURL(textureUrlRef.current);
      if (hdrUrlRef.current) URL.revokeObjectURL(hdrUrlRef.current);
    };
  }, [addToast]);

  // Sync reactive settings to Three.js engine
  useEffect(() => {
    sceneRef.current?.setBackgroundColor(backgroundColor);
  }, [backgroundColor]);

  useEffect(() => {
    sceneRef.current?.setWireframeMode(wireframeMode);
  }, [wireframeMode]);

  useEffect(() => {
    sceneRef.current?.setAutoRotate(autoRotate);
  }, [autoRotate]);

  useEffect(() => {
    sceneRef.current?.setShowGrid(showGrid);
  }, [showGrid]);

  useEffect(() => {
    sceneRef.current?.setLighting(lighting);
  }, [lighting]);

  useEffect(() => {
    sceneRef.current?.setHotspots(hotspots);
  }, [hotspots]);

  useEffect(() => {
    sceneRef.current?.setHotspotMode(hotspotMode);
  }, [hotspotMode]);

  // Fetch API health, saved configs, and uploaded models on boot
  const refreshBackendData = useCallback(async () => {
    setIsLoadingSaved(true);
    try {
      const health = await checkApiHealth();
      setApiHealth(health);
      if (health.database === 'connected') {
        const [settingsRes, modelsRes] = await Promise.all([
          fetchViewerSettings(),
          fetchUploadedModels(),
        ]);
        setSavedConfigs(settingsRes.settings || []);
        setUploadedModels(modelsRes.models || []);
      }
    } catch {
      setApiHealth(null);
    } finally {
      setIsLoadingSaved(false);
    }
  }, []);

  useEffect(() => {
    refreshBackendData();
  }, [refreshBackendData]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;

      if (e.key === 'Escape') {
        setHotspotMode(false);
        setActiveHotspotId(null);
      } else if (e.key.toLowerCase() === 'r') {
        sceneRef.current?.resetCamera();
      } else if (e.key.toLowerCase() === 'w') {
        setWireframeMode((prev) => !prev);
      } else if (e.key.toLowerCase() === 'g') {
        setShowGrid((prev) => !prev);
      } else if (e.key.toLowerCase() === 'h') {
        setHotspotMode((prev) => !prev);
      } else if (e.key === ' ') {
        e.preventDefault();
        setAutoRotate((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Track fullscreen changes
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const loadModelUrl = useCallback(
    async ({ url, name, id = null, dbId = null, defaultHotspots = [], resetCamera = true }) => {
      if (!sceneRef.current) return;
      setIsModelLoading(true);
      setLoadingLabel(`Loading ${name}…`);
      setActiveHotspotId(null);
      setHotspotMode(false);

      try {
        const stats = await sceneRef.current.loadModel(url, { resetCamera });
        setActiveModel({ id, dbId, name, url });
        setModelStats(stats);
        setHotspots(defaultHotspots);
        addToast(`Loaded ${name}`, 'success', 2200);
      } catch (err) {
        addToast(`Could not load ${name}: ${err.message}`, 'error', 4500);
      } finally {
        setIsModelLoading(false);
      }
    },
    [addToast]
  );

  const handleSelectSampleModel = useCallback(
    (item) => {
      loadModelUrl({
        id: item.id,
        dbId: null,
        name: item.name,
        url: item.url,
        defaultHotspots: item.defaultHotspots || [],
      });
    },
    [loadModelUrl]
  );

  const handleUploadFile = useCallback(
    async (file) => {
      const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
      if (ext !== '.glb' && ext !== '.gltf') {
        addToast('Please select a valid .glb or .gltf 3D model file.', 'error');
        return;
      }

      setIsUploading(true);
      setIsModelLoading(true);
      setLoadingLabel(`Uploading ${file.name}…`);

      try {
        const res = await uploadModelToServer(file);
        const targetUrl = res.relativePath || res.fileUrl;
        const modelName = file.name.replace(/\.(glb|gltf)$/i, '');

        await loadModelUrl({
          id: res.model?.id || `upload-${Date.now()}`,
          dbId: res.model?.id || null,
          name: modelName,
          url: targetUrl,
          defaultHotspots: [],
        });

        if (res.persistedInDb && res.model) {
          setUploadedModels((prev) => [res.model, ...prev]);
        }
        addToast(
          res.persistedInDb
            ? 'Model uploaded to backend & saved to library.'
            : 'Model uploaded locally on server.',
          'success'
        );
      } catch (err) {
        // Offline graceful fallback so local inspection still works seamlessly
        if (localObjectUrlRef.current) URL.revokeObjectURL(localObjectUrlRef.current);
        const blobUrl = URL.createObjectURL(file);
        localObjectUrlRef.current = blobUrl;

        await loadModelUrl({
          id: `local-${Date.now()}`,
          dbId: null,
          name: file.name.replace(/\.(glb|gltf)$/i, ''),
          url: blobUrl,
          defaultHotspots: [],
        });
        addToast(`Loaded locally (backend unreachable: ${err.message}).`, 'info', 4500);
      } finally {
        setIsUploading(false);
      }
    },
    [addToast, loadModelUrl]
  );

  const handleMaterialChange = useCallback((partial) => {
    setMaterial((prev) => {
      const next = { ...prev, ...partial };
      sceneRef.current?.applyMaterialState(next);
      return next;
    });
  }, []);

  const handleSelectEnvironment = useCallback(
    (envPreset) => {
      const applied = sceneRef.current?.setEnvironmentPreset(envPreset.id);
      if (applied) {
        setLighting({
          environment: applied.id,
          ambientIntensity: applied.ambient,
          directionalIntensity: applied.directional,
          exposure: applied.defaultExposure,
        });
        setBackgroundColor(applied.defaultBg);
      }
    },
    []
  );

  const handleUploadHDR = useCallback(
    async (file) => {
      if (!file.name.toLowerCase().endsWith('.hdr')) {
        addToast('Please choose an equirectangular .hdr environment file.', 'error');
        return;
      }
      try {
        if (hdrUrlRef.current) URL.revokeObjectURL(hdrUrlRef.current);
        const url = URL.createObjectURL(file);
        hdrUrlRef.current = url;
        await sceneRef.current?.loadCustomHDR(url);
        setLighting((prev) => ({ ...prev, environment: 'custom' }));
        addToast(`Applied HDR environment: ${file.name}`, 'success');
      } catch (err) {
        addToast(`Failed to load HDR file: ${err.message}`, 'error');
      }
    },
    [addToast]
  );

  const handleUploadTexture = useCallback(
    async (file) => {
      try {
        if (textureUrlRef.current) URL.revokeObjectURL(textureUrlRef.current);
        const url = URL.createObjectURL(file);
        textureUrlRef.current = url;
        await sceneRef.current?.loadCustomTexture(url);
        setHasCustomTexture(true);
        addToast(`Texture applied: ${file.name}`, 'success');
      } catch (err) {
        addToast(`Could not load texture: ${err.message}`, 'error');
      }
    },
    [addToast]
  );

  const handleClearTexture = useCallback(() => {
    sceneRef.current?.clearCustomTexture();
    setHasCustomTexture(false);
    addToast('Custom texture cleared.', 'info', 2000);
  }, [addToast]);

  const handleFocusHotspot = useCallback((hs) => {
    setActiveHotspotId(hs.id);
    sceneRef.current?.focusHotspot(hs);
  }, []);

  const handleUpdateHotspot = useCallback((id, patch) => {
    setHotspots((prev) => prev.map((h) => (h.id === id ? { ...h, ...patch } : h)));
  }, []);

  const handleDeleteHotspot = useCallback((id) => {
    setHotspots((prev) => prev.filter((h) => h.id !== id));
    setActiveHotspotId((curr) => (curr === id ? null : curr));
  }, []);

  const handleSnapshot = useCallback(() => {
    if (!sceneRef.current) return;
    const dataUrl = sceneRef.current.captureSnapshot();
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `${activeModel.name.toLowerCase().replace(/\s+/g, '-')}-render.png`;
    link.click();
    addToast('PNG snapshot exported.', 'success', 2200);
  }, [activeModel.name, addToast]);

  const handleToggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const handleSaveConfig = useCallback(
    async (label) => {
      setIsSavingConfig(true);
      try {
        const payload = {
          label: label || `${activeModel.name} View`,
          modelId: activeModel.dbId || null,
          modelUrl: activeModel.url.startsWith('blob:')
            ? SAMPLE_MODELS[0].url
            : activeModel.url,
          modelName: activeModel.name,
          backgroundColor,
          wireframeMode,
          material,
          lighting,
          camera: sceneRef.current?.getCameraState() || null,
          autoRotate,
          showGrid,
          hotspots,
        };
        const res = await saveViewerSettings(payload);
        setSavedConfigs((prev) => [res.setting, ...prev]);
        addToast('Viewer configuration saved to MongoDB.', 'success');
        return true;
      } catch (err) {
        addToast(`Save failed: ${err.message}`, 'error', 4500);
        return false;
      } finally {
        setIsSavingConfig(false);
      }
    },
    [
      activeModel,
      backgroundColor,
      wireframeMode,
      material,
      lighting,
      autoRotate,
      showGrid,
      hotspots,
      addToast,
    ]
  );

  const handleLoadConfig = useCallback(
    async (cfg) => {
      if (cfg.modelUrl && cfg.modelUrl !== activeModel.url) {
        await loadModelUrl({
          id: cfg.modelId || cfg.id,
          dbId: cfg.modelId || null,
          name: cfg.modelName || 'Saved Model',
          url: cfg.modelUrl,
          defaultHotspots: cfg.hotspots || [],
          resetCamera: false,
        });
      } else {
        setHotspots(cfg.hotspots || []);
      }

      setBackgroundColor(cfg.backgroundColor);
      setWireframeMode(Boolean(cfg.wireframeMode));
      setAutoRotate(Boolean(cfg.autoRotate));
      setShowGrid(cfg.showGrid !== undefined ? Boolean(cfg.showGrid) : true);

      if (cfg.material) {
        setMaterial(cfg.material);
        sceneRef.current?.applyMaterialState(cfg.material);
      }
      if (cfg.lighting) {
        if (cfg.lighting.environment !== 'custom') {
          sceneRef.current?.setEnvironmentPreset(cfg.lighting.environment);
        }
        setLighting(cfg.lighting);
      }
      if (cfg.camera) {
        sceneRef.current?.setCameraState(cfg.camera);
      }

      addToast(`Restored "${cfg.label}"`, 'success', 2600);
    },
    [activeModel.url, loadModelUrl, addToast]
  );

  const handleDeleteConfig = useCallback(
    async (id) => {
      try {
        await deleteViewerSetting(id);
        setSavedConfigs((prev) => prev.filter((c) => c.id !== id));
        addToast('Configuration deleted.', 'info', 2200);
      } catch (err) {
        addToast(`Delete failed: ${err.message}`, 'error');
      }
    },
    [addToast]
  );

  const handleSelectUploadedModel = useCallback(
    (m) => {
      loadModelUrl({
        id: m.id,
        dbId: m.id,
        name: m.originalName.replace(/\.(glb|gltf)$/i, ''),
        url: m.relativePath || m.url,
        defaultHotspots: [],
      });
    },
    [loadModelUrl]
  );

  const handleDeleteUploadedModel = useCallback(
    async (id) => {
      try {
        await deleteUploadedModel(id);
        setUploadedModels((prev) => prev.filter((m) => m.id !== id));
        addToast('Uploaded model deleted from server.', 'info', 2400);
      } catch (err) {
        addToast(`Could not delete model: ${err.message}`, 'error');
      }
    },
    [addToast]
  );

  return (
    <main className="relative h-screen w-screen overflow-hidden" style={{ backgroundColor }}>
      <input
        ref={fileInputRef}
        type="file"
        accept=".glb,.gltf"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleUploadFile(file);
          e.target.value = '';
        }}
      />

      <ViewerCanvas
        containerRef={containerRef}
        isLoading={isModelLoading}
        loadingLabel={loadingLabel}
        hotspotMode={hotspotMode}
        onFileDrop={handleUploadFile}
        isDark={isDark}
      />

      <HotspotOverlay
        hotspots={hotspots}
        pinRefs={pinRefs}
        activeHotspotId={activeHotspotId}
        onSelectHotspot={handleFocusHotspot}
        onCloseCard={() => setActiveHotspotId(null)}
        isDark={isDark}
      />

      <TopBar
        isDark={isDark}
        sampleModels={SAMPLE_MODELS}
        activeModelUrl={activeModel.url}
        onSelectModel={handleSelectSampleModel}
        onTriggerUpload={() => fileInputRef.current?.click()}
        onSnapshot={handleSnapshot}
        panelOpen={panelOpen}
        onTogglePanel={() => setPanelOpen((prev) => !prev)}
        apiHealth={apiHealth}
        isUploading={isUploading}
      />

      {/* Minimal top-left telemetry badge (no overlap with bottom toolbar) */}
      {modelStats && (
        <div
          className={`pointer-events-none fixed top-[72px] left-4 z-10 hidden rounded-xl border px-3 py-1.5 text-[10px] backdrop-blur-md md:block ${
            isDark
              ? 'border-white/10 bg-slate-900/65 text-slate-300'
              : 'border-slate-900/8 bg-white/75 text-slate-600'
          }`}
        >
          <div className="flex items-center gap-2 font-mono">
            <span className="font-semibold opacity-95">{activeModel.name}</span>
            <span className="opacity-35">·</span>
            <span>{modelStats.meshCount} meshes</span>
            <span className="opacity-35">·</span>
            <span>{modelStats.triangleCount.toLocaleString()} tris</span>
          </div>
          <p className="mt-0.5 opacity-55">
            Drag to orbit · Scroll to zoom · Right-drag to pan
          </p>
        </div>
      )}

      <FloatingToolbar
        isDark={isDark}
        wireframeMode={wireframeMode}
        onToggleWireframe={() => setWireframeMode((prev) => !prev)}
        autoRotate={autoRotate}
        onToggleAutoRotate={() => setAutoRotate((prev) => !prev)}
        showGrid={showGrid}
        onToggleGrid={() => setShowGrid((prev) => !prev)}
        hotspotMode={hotspotMode}
        onToggleHotspotMode={() => setHotspotMode((prev) => !prev)}
        onResetCamera={() => sceneRef.current?.resetCamera()}
        isFullscreen={isFullscreen}
        onToggleFullscreen={handleToggleFullscreen}
        panelOpen={panelOpen}
      />

      <ControlPanel
        open={panelOpen}
        isDark={isDark}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        sampleModels={SAMPLE_MODELS}
        activeModelUrl={activeModel.url}
        onSelectSampleModel={handleSelectSampleModel}
        backgroundColor={backgroundColor}
        onBackgroundChange={setBackgroundColor}
        wireframeMode={wireframeMode}
        onToggleWireframe={() => setWireframeMode((prev) => !prev)}
        lighting={lighting}
        onLightingChange={(partial) => setLighting((prev) => ({ ...prev, ...partial }))}
        onSelectEnvironment={handleSelectEnvironment}
        onUploadHDR={handleUploadHDR}
        material={material}
        onMaterialChange={handleMaterialChange}
        onUploadTexture={handleUploadTexture}
        onClearTexture={handleClearTexture}
        hasCustomTexture={hasCustomTexture}
        hotspots={hotspots}
        hotspotMode={hotspotMode}
        onToggleHotspotMode={() => setHotspotMode((prev) => !prev)}
        activeHotspotId={activeHotspotId}
        onFocusHotspot={handleFocusHotspot}
        onUpdateHotspot={handleUpdateHotspot}
        onDeleteHotspot={handleDeleteHotspot}
        onTriggerUpload={() => fileInputRef.current?.click()}
        isUploading={isUploading}
        dbConnected={dbConnected}
        savedConfigs={savedConfigs}
        uploadedModels={uploadedModels}
        isLoadingSaved={isLoadingSaved}
        isSavingConfig={isSavingConfig}
        onSaveConfig={handleSaveConfig}
        onLoadConfig={handleLoadConfig}
        onDeleteConfig={handleDeleteConfig}
        onRefreshSaved={refreshBackendData}
        onSelectUploadedModel={handleSelectUploadedModel}
        onDeleteUploadedModel={handleDeleteUploadedModel}
      />

      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </main>
  );
}
