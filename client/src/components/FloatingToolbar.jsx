import {
  Grid3x3,
  MapPinPlus,
  Maximize2,
  Minimize2,
  Orbit,
  RotateCcw,
  Waypoints,
} from 'lucide-react';

export function FloatingToolbar({
  isDark,
  wireframeMode,
  onToggleWireframe,
  autoRotate,
  onToggleAutoRotate,
  showGrid,
  onToggleGrid,
  hotspotMode,
  onToggleHotspotMode,
  onResetCamera,
  isFullscreen,
  onToggleFullscreen,
  panelOpen,
}) {
  const surface = isDark
    ? 'bg-slate-900/75 border-white/12 text-slate-200 shadow-black/35'
    : 'bg-white/82 border-slate-900/10 text-slate-700 shadow-slate-900/10';

  const btnBase =
    'group relative flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-medium transition-all';

  const btnState = (active) =>
    active
      ? 'bg-blue-600 text-white shadow-sm'
      : isDark
      ? 'hover:bg-white/10 text-slate-200'
      : 'hover:bg-slate-900/6 text-slate-700';

  return (
    <div
      className={`fixed bottom-4 z-20 flex items-center gap-1 rounded-2xl border p-1.5 shadow-xl backdrop-blur-md transition-all duration-300 ${surface}`}
      style={{
        left: panelOpen ? 'calc(50% - 160px)' : '50%',
        transform: 'translateX(-50%)',
      }}
    >
      <button
        type="button"
        onClick={onResetCamera}
        title="Reset Camera View (R)"
        className={`${btnBase} ${btnState(false)}`}
      >
        <RotateCcw className="h-4 w-4" />
        <span className="hidden md:inline">Reset</span>
      </button>

      <div className={`mx-0.5 h-5 w-px ${isDark ? 'bg-white/12' : 'bg-slate-900/10'}`} />

      <button
        type="button"
        onClick={onToggleWireframe}
        title="Toggle Wireframe Mode (W)"
        className={`${btnBase} ${btnState(wireframeMode)}`}
      >
        <Waypoints className="h-4 w-4" />
        <span className="hidden md:inline">Wireframe</span>
      </button>

      <button
        type="button"
        onClick={onToggleAutoRotate}
        title="Auto-Rotate Turntable (Space)"
        className={`${btnBase} ${btnState(autoRotate)}`}
      >
        <Orbit className="h-4 w-4" />
        <span className="hidden md:inline">Orbit</span>
      </button>

      <button
        type="button"
        onClick={onToggleGrid}
        title="Toggle Floor Grid (G)"
        className={`${btnBase} ${btnState(showGrid)}`}
      >
        <Grid3x3 className="h-4 w-4" />
        <span className="hidden lg:inline">Grid</span>
      </button>

      <div className={`mx-0.5 h-5 w-px ${isDark ? 'bg-white/12' : 'bg-slate-900/10'}`} />

      <button
        type="button"
        onClick={onToggleHotspotMode}
        title="Add Hotspot Annotation (H)"
        className={`${btnBase} ${btnState(hotspotMode)}`}
      >
        <MapPinPlus className="h-4 w-4" />
        <span className="hidden md:inline">{hotspotMode ? 'Click Model' : 'Hotspot'}</span>
      </button>

      <button
        type="button"
        onClick={onToggleFullscreen}
        title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
        className={`${btnBase} ${btnState(false)}`}
      >
        {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
      </button>
    </div>
  );
}
