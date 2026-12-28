import { Box, Camera, PanelRightClose, PanelRightOpen, Upload } from 'lucide-react';

export function TopBar({
  isDark,
  sampleModels,
  activeModelUrl,
  onSelectModel,
  onTriggerUpload,
  onSnapshot,
  panelOpen,
  onTogglePanel,
  apiHealth,
  isUploading,
}) {
  const surface = isDark
    ? 'bg-slate-900/72 text-slate-100 border-white/12 shadow-black/30'
    : 'bg-white/78 text-slate-900 border-slate-900/10 shadow-slate-900/8';

  const subtleBtn = isDark
    ? 'hover:bg-white/10 text-slate-200 border-white/10'
    : 'hover:bg-slate-900/6 text-slate-700 border-slate-900/10';

  const dbStatus = apiHealth?.database || 'offline';
  const statusColor =
    dbStatus === 'connected'
      ? 'bg-emerald-500'
      : dbStatus === 'connecting'
      ? 'bg-amber-400'
      : 'bg-rose-400';

  const statusLabel =
    dbStatus === 'connected'
      ? 'API + MongoDB Live'
      : apiHealth
      ? 'API Live · DB Offline'
      : 'Offline Preview';

  return (
    <header className="pointer-events-none fixed top-0 left-0 right-0 z-20 flex items-center justify-between gap-3 p-3.5 sm:p-4">
      {/* Brand + quick model picker */}
      <div className={`pointer-events-auto flex items-center gap-3 rounded-2xl border px-3 py-2 shadow-lg backdrop-blur-md transition-colors ${surface}`}>
        <div className="flex items-center gap-2.5 pr-2 sm:border-r sm:border-current/10">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm">
            <Box className="h-4.5 w-4.5" strokeWidth={2.2} />
          </div>
          <div className="leading-tight">
            <h1 className="font-display text-sm font-bold tracking-tight">Aura3D Studio</h1>
            <div className="flex items-center gap-1.5 text-[10px] font-medium opacity-65">
              <span className={`inline-block h-1.5 w-1.5 rounded-full ${statusColor}`} />
              <span>{statusLabel}</span>
            </div>
          </div>
        </div>

        {/* Sample product switcher */}
        <nav className="hidden items-center gap-1 sm:flex" aria-label="Sample 3D Models">
          {sampleModels.map((item) => {
            const active = activeModelUrl === item.url;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectModel(item)}
                className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all ${
                  active
                    ? 'bg-blue-600 text-white shadow-sm'
                    : isDark
                    ? 'text-slate-300 hover:bg-white/10'
                    : 'text-slate-600 hover:bg-slate-900/6'
                }`}
              >
                {item.name}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Right actions */}
      <div className={`pointer-events-auto flex items-center gap-1.5 rounded-2xl border p-1.5 shadow-lg backdrop-blur-md transition-colors ${surface}`}>
        <button
          type="button"
          onClick={onTriggerUpload}
          disabled={isUploading}
          className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60"
        >
          <Upload className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{isUploading ? 'Uploading…' : 'Upload GLB'}</span>
        </button>

        <button
          type="button"
          onClick={onSnapshot}
          title="Export PNG Snapshot"
          className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border transition ${subtleBtn}`}
        >
          <Camera className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onTogglePanel}
          title={panelOpen ? 'Hide Studio Panel' : 'Open Studio Panel'}
          className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border transition ${subtleBtn}`}
        >
          {panelOpen ? (
            <PanelRightClose className="h-4 w-4" />
          ) : (
            <PanelRightOpen className="h-4 w-4" />
          )}
        </button>
      </div>
    </header>
  );
}
