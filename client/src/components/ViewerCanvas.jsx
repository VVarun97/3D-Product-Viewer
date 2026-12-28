import { useState } from 'react';
import { Loader2, UploadCloud } from 'lucide-react';

export function ViewerCanvas({
  containerRef,
  isLoading,
  loadingLabel,
  hotspotMode,
  onFileDrop,
  isDark,
}) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e) => {
    e.preventDefault();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    if (e.currentTarget === e.target) setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) onFileDrop(file);
  };

  return (
    <div
      className="relative h-full w-full overflow-hidden select-none"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div ref={containerRef} className="h-full w-full" />

      {/* Hotspot placement indicator banner */}
      {hotspotMode && (
        <div className="pointer-events-none fixed top-20 left-1/2 z-20 -translate-x-1/2 rounded-full bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white shadow-lg">
          Click any surface on the 3D model to place a hotspot · Press Esc to exit
        </div>
      )}

      {/* Loading overlay */}
      {isLoading && (
        <div
          className={`pointer-events-none fixed inset-0 z-10 flex flex-col items-center justify-center gap-3 backdrop-blur-[2px] ${
            isDark ? 'bg-slate-950/35 text-slate-100' : 'bg-white/35 text-slate-800'
          }`}
        >
          <div className="flex items-center gap-2.5 rounded-2xl border border-current/10 bg-white/85 px-4 py-2.5 text-xs font-semibold text-slate-800 shadow-lg backdrop-blur-md">
            <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
            <span>{loadingLabel || 'Loading 3D model…'}</span>
          </div>
        </div>
      )}

      {/* Drag-and-drop overlay */}
      {isDragging && (
        <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-blue-600/15 backdrop-blur-xs">
          <div className="flex flex-col items-center gap-2 rounded-3xl border-2 border-dashed border-blue-500 bg-white/92 px-10 py-8 text-slate-900 shadow-2xl">
            <UploadCloud className="h-10 w-10 text-blue-600" />
            <p className="font-display text-base font-bold">Drop .GLB or .GLTF model</p>
            <p className="text-xs text-slate-500">Uploads to server &amp; loads instantly in viewport</p>
          </div>
        </div>
      )}
    </div>
  );
}
