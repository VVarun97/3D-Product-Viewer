import { useState } from 'react';
import {
  BookmarkPlus,
  Clock,
  FolderOpen,
  RefreshCw,
  Trash2,
  Waypoints,
  MapPin,
  Box,
} from 'lucide-react';

function formatTimestamp(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function formatBytes(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function SavedConfigsTab({
  isDark,
  dbConnected,
  savedConfigs,
  uploadedModels,
  isLoading,
  isSaving,
  onSaveConfig,
  onLoadConfig,
  onDeleteConfig,
  onRefresh,
  onSelectUploadedModel,
  onDeleteUploadedModel,
  currentModelUrl,
}) {
  const [label, setLabel] = useState('');

  const cardClass = isDark
    ? 'border-white/10 bg-white/5 hover:bg-white/8'
    : 'border-slate-900/8 bg-slate-900/[0.025] hover:bg-slate-900/[0.045]';

  const inputClass = isDark
    ? 'border-white/12 bg-slate-950/60 text-slate-100 placeholder:text-slate-500 focus:border-blue-500'
    : 'border-slate-900/12 bg-white text-slate-900 placeholder:text-slate-400 focus:border-blue-500';

  const handleSubmit = async (e) => {
    e.preventDefault();
    const ok = await onSaveConfig(label.trim());
    if (ok) setLabel('');
  };

  return (
    <div className="space-y-5">
      {/* Save current configuration form */}
      <form onSubmit={handleSubmit} className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider opacity-60">
            Save Current View
          </span>
          <button
            type="button"
            onClick={onRefresh}
            title="Refresh from MongoDB"
            className="cursor-pointer rounded-md p-1 opacity-60 transition hover:opacity-100"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
        <div className="flex gap-2">
          <input
            id="preset-label-input"
            name="presetLabel"
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Preset name (e.g. Studio Hero)"
            maxLength={80}
            className={`w-full rounded-xl border px-3 py-2 text-xs outline-none transition ${inputClass}`}
          />
          <button
            type="submit"
            disabled={isSaving || !dbConnected}
            title={!dbConnected ? 'Connect MongoDB to persist viewer settings' : 'Save settings'}
            className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <BookmarkPlus className="h-3.5 w-3.5" />
            <span>{isSaving ? 'Saving' : 'Save'}</span>
          </button>
        </div>
        {!dbConnected && (
          <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-2 text-[11px] leading-snug text-amber-600 dark:text-amber-300">
            MongoDB is not connected. Add <code className="font-mono">MONGODB_URI</code> in{' '}
            <code className="font-mono">server/.env</code> to save &amp; fetch presets.
          </p>
        )}
      </form>

      {/* Saved viewer presets list */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider opacity-60">
            Saved Presets ({savedConfigs.length})
          </span>
        </div>

        {savedConfigs.length === 0 ? (
          <div className={`rounded-xl border border-dashed p-4 text-center text-xs opacity-60 ${isDark ? 'border-white/15' : 'border-slate-900/15'}`}>
            {dbConnected
              ? 'No presets saved yet. Capture your first configuration above.'
              : 'Presets appear here once MongoDB is connected.'}
          </div>
        ) : (
          <div className="space-y-2">
            {savedConfigs.map((cfg) => (
              <div
                key={cfg.id}
                className={`group rounded-xl border p-2.5 transition ${cardClass}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="h-7 w-7 shrink-0 rounded-lg border border-black/15 shadow-inner"
                      style={{ backgroundColor: cfg.backgroundColor }}
                      title={`Background: ${cfg.backgroundColor}`}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold">{cfg.label}</p>
                      <p className="truncate text-[10px] opacity-60">{cfg.modelName || 'Product Model'}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onLoadConfig(cfg)}
                      title="Restore Configuration"
                      className="cursor-pointer rounded-lg bg-blue-600/12 px-2 py-1 text-[10px] font-semibold text-blue-600 transition hover:bg-blue-600 hover:text-white"
                    >
                      Load
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteConfig(cfg.id)}
                      title="Delete Preset"
                      className="cursor-pointer rounded-lg p-1 opacity-50 transition hover:bg-rose-500/15 hover:text-rose-500 hover:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] opacity-65">
                  <span className="font-mono">{cfg.backgroundColor}</span>
                  {cfg.wireframeMode && (
                    <span className="inline-flex items-center gap-1 rounded bg-indigo-500/15 px-1.5 py-0.5 font-medium text-indigo-500">
                      <Waypoints className="h-2.5 w-2.5" /> Wire
                    </span>
                  )}
                  {cfg.hotspots?.length > 0 && (
                    <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-1.5 py-0.5 font-medium text-emerald-600">
                      <MapPin className="h-2.5 w-2.5" /> {cfg.hotspots.length}
                    </span>
                  )}
                  <span className="ml-auto inline-flex items-center gap-1">
                    <Clock className="h-2.5 w-2.5" />
                    {formatTimestamp(cfg.savedAt || cfg.createdAt)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Uploaded models stored on backend */}
      <div className="space-y-2 border-t border-current/10 pt-4">
        <span className="text-[11px] font-semibold uppercase tracking-wider opacity-60">
          Server Model Library ({uploadedModels.length})
        </span>
        {uploadedModels.length === 0 ? (
          <div className={`rounded-xl border border-dashed p-3.5 text-center text-[11px] opacity-60 ${isDark ? 'border-white/15' : 'border-slate-900/15'}`}>
            <FolderOpen className="mx-auto mb-1 h-4 w-4 opacity-60" />
            Uploaded .glb/.gltf models are stored here.
          </div>
        ) : (
          <div className="space-y-1.5">
            {uploadedModels.map((m) => {
              const active = currentModelUrl === m.url || currentModelUrl === m.relativePath;
              return (
                <div
                  key={m.id}
                  className={`flex items-center gap-2 rounded-xl border p-2 transition ${
                    active ? 'border-blue-500 bg-blue-600/8' : cardClass
                  }`}
                >
                  <Box className="h-4 w-4 shrink-0 text-blue-500" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium">{m.originalName}</p>
                    <p className="font-mono text-[10px] opacity-55">
                      {m.extension.toUpperCase()} · {formatBytes(m.sizeBytes)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectUploadedModel(m)}
                    className="cursor-pointer rounded-lg bg-blue-600/12 px-2 py-1 text-[10px] font-semibold text-blue-600 transition hover:bg-blue-600 hover:text-white"
                  >
                    Open
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteUploadedModel(m.id)}
                    title="Delete uploaded file"
                    className="cursor-pointer rounded-lg p-1 opacity-50 transition hover:bg-rose-500/15 hover:text-rose-500 hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
