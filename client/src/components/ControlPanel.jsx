import { useRef, useState } from 'react';
import {
  Bookmark,
  ImagePlus,
  MapPin,
  MapPinPlus,
  Palette,
  SlidersHorizontal,
  Sparkles,
  SunMedium,
  Trash2,
  Upload,
  Waypoints,
  X,
} from 'lucide-react';
import { BACKGROUND_SWATCHES } from '../constants/models.js';
import { ENVIRONMENT_PRESETS } from '../three/environmentPresets.js';
import { COLOR_SWATCHES, MATERIAL_PRESETS } from '../three/materialPresets.js';
import { SavedConfigsTab } from './SavedConfigsTab.jsx';

const TABS = [
  { id: 'scene', label: 'Scene', icon: SlidersHorizontal },
  { id: 'material', label: 'Material', icon: Palette },
  { id: 'hotspots', label: 'Pins', icon: MapPin },
  { id: 'saved', label: 'Saved', icon: Bookmark },
];

export function ControlPanel({
  open,
  isDark,
  activeTab,
  onTabChange,
  sampleModels,
  activeModelUrl,
  onSelectSampleModel,
  backgroundColor,
  onBackgroundChange,
  wireframeMode,
  onToggleWireframe,
  lighting,
  onLightingChange,
  onSelectEnvironment,
  onUploadHDR,
  material,
  onMaterialChange,
  onUploadTexture,
  onClearTexture,
  hasCustomTexture,
  hotspots,
  hotspotMode,
  onToggleHotspotMode,
  activeHotspotId,
  onFocusHotspot,
  onUpdateHotspot,
  onDeleteHotspot,
  onTriggerUpload,
  isUploading,
  // Saved configs & library props
  dbConnected,
  savedConfigs,
  uploadedModels,
  isLoadingSaved,
  isSavingConfig,
  onSaveConfig,
  onLoadConfig,
  onDeleteConfig,
  onRefreshSaved,
  onSelectUploadedModel,
  onDeleteUploadedModel,
}) {
  const hdrInputRef = useRef(null);
  const texInputRef = useRef(null);
  const [editingId, setEditingId] = useState(null);

  if (!open) return null;

  const surface = isDark
    ? 'bg-slate-900/82 border-white/12 text-slate-100 shadow-black/40'
    : 'bg-white/86 border-slate-900/10 text-slate-900 shadow-slate-900/12';

  const cardBg = isDark
    ? 'bg-white/5 border-white/10'
    : 'bg-slate-900/[0.025] border-slate-900/8';

  const sliderTrack = isDark ? 'bg-slate-700' : 'bg-slate-200';

  const inputClass = isDark
    ? 'border-white/12 bg-slate-950/60 text-slate-100 placeholder:text-slate-500 focus:border-blue-500'
    : 'border-slate-900/12 bg-white text-slate-900 placeholder:text-slate-400 focus:border-blue-500';

  return (
    <aside
      className={`fixed top-18 right-3.5 bottom-3.5 z-20 flex w-[312px] max-w-[calc(100vw-28px)] flex-col overflow-hidden rounded-2xl border shadow-2xl backdrop-blur-md transition-colors sm:right-4 sm:bottom-4 ${surface}`}
    >
      {/* Tabs */}
      <div className={`grid grid-cols-4 border-b p-1.5 ${isDark ? 'border-white/10' : 'border-slate-900/8'}`}>
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl py-1.5 text-[10px] font-semibold transition ${
                active
                  ? 'bg-blue-600 text-white shadow-sm'
                  : isDark
                  ? 'text-slate-400 hover:bg-white/8 hover:text-slate-100'
                  : 'text-slate-500 hover:bg-slate-900/6 hover:text-slate-900'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Scrollable tab content */}
      <div className="panel-scroll flex-1 overflow-y-auto p-4">
        {activeTab === 'scene' && (
          <div className="space-y-5">
            {/* Mobile sample model picker */}
            <div className="space-y-2 sm:hidden">
              <span className="text-[11px] font-semibold uppercase tracking-wider opacity-60">
                Sample Models
              </span>
              <div className="flex flex-wrap gap-1.5">
                {sampleModels.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectSampleModel(item)}
                    className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                      activeModelUrl === item.url
                        ? 'bg-blue-600 text-white'
                        : isDark
                        ? 'bg-white/10 text-slate-200'
                        : 'bg-slate-900/6 text-slate-700'
                    }`}
                  >
                    {item.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Upload GLB/GLTF drop button */}
            <div className="space-y-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider opacity-60">
                3D Model Upload
              </span>
              <button
                type="button"
                onClick={onTriggerUpload}
                disabled={isUploading}
                className={`flex w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed px-3 py-4 text-center transition hover:border-blue-500 hover:bg-blue-600/6 ${
                  isDark ? 'border-white/20' : 'border-slate-900/18'
                }`}
              >
                <Upload className="h-5 w-5 text-blue-500" />
                <span className="text-xs font-semibold">
                  {isUploading ? 'Uploading model…' : 'Upload .GLB or .GLTF'}
                </span>
                <span className="text-[10px] opacity-55">
                  Or drag &amp; drop directly onto the canvas
                </span>
              </button>
            </div>

            {/* Background Color Picker */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider opacity-60">
                  Background Color
                </span>
                <span className="font-mono text-[11px] uppercase opacity-70">{backgroundColor}</span>
              </div>
              <div className="flex items-center gap-2">
                <label className="flex h-8 w-10 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-black/15 shadow-inner">
                  <input
                    type="color"
                    value={backgroundColor}
                    onChange={(e) => onBackgroundChange(e.target.value)}
                    className="studio-color h-full w-full"
                    aria-label="Pick viewport background color"
                  />
                </label>
                <div className="flex flex-1 items-center justify-between gap-1.5">
                  {BACKGROUND_SWATCHES.map((sw) => {
                    const active = backgroundColor.toLowerCase() === sw.hex.toLowerCase();
                    return (
                      <button
                        key={sw.hex}
                        type="button"
                        onClick={() => onBackgroundChange(sw.hex)}
                        title={sw.label}
                        className={`h-7 flex-1 cursor-pointer rounded-lg border transition hover:scale-105 ${
                          active
                            ? 'ring-2 ring-blue-500 ring-offset-1 border-white'
                            : isDark
                            ? 'border-white/25'
                            : 'border-black/15'
                        }`}
                        style={{ backgroundColor: sw.hex }}
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Wireframe Mode Toggle */}
            <div className={`flex items-center justify-between rounded-xl border px-3 py-2.5 ${cardBg}`}>
              <div className="flex items-center gap-2.5">
                <Waypoints className="h-4 w-4 text-blue-500" />
                <div>
                  <p className="text-xs font-semibold">Wireframe Mode</p>
                  <p className="text-[10px] opacity-60">Inspect mesh topology</p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={wireframeMode}
                onClick={onToggleWireframe}
                className={`relative h-5.5 w-10 cursor-pointer rounded-full transition-colors ${
                  wireframeMode ? 'bg-blue-600' : isDark ? 'bg-slate-700' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 h-4.5 w-4.5 rounded-full bg-white shadow transition-transform ${
                    wireframeMode ? 'translate-x-4.5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* HDRI Environment Lighting */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider opacity-60">
                  <Sparkles className="h-3 w-3" /> HDRI Environment
                </span>
                <button
                  type="button"
                  onClick={() => hdrInputRef.current?.click()}
                  className="cursor-pointer text-[10px] font-semibold text-blue-500 hover:underline"
                >
                  Load .HDR
                </button>
                <input
                  ref={hdrInputRef}
                  type="file"
                  accept=".hdr"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onUploadHDR(file);
                    e.target.value = '';
                  }}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                {ENVIRONMENT_PRESETS.map((env) => {
                  const active = lighting.environment === env.id;
                  return (
                    <button
                      key={env.id}
                      type="button"
                      onClick={() => onSelectEnvironment(env)}
                      className={`flex cursor-pointer items-center gap-2 rounded-xl border p-2 text-left transition ${
                        active
                          ? 'border-blue-500 bg-blue-600/10 ring-1 ring-blue-500/40'
                          : `${cardBg} hover:border-blue-500/50`
                      }`}
                    >
                      <span
                        className="h-7 w-7 shrink-0 rounded-lg border border-black/10"
                        style={{ background: env.swatch }}
                      />
                      <span className="min-w-0">
                        <span className="block truncate text-[11px] font-semibold">{env.name}</span>
                        <span className="block truncate text-[9px] opacity-55">{env.description}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Light Intensities */}
            <div className="space-y-3">
              <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider opacity-60">
                <SunMedium className="h-3 w-3" /> Lighting Balance
              </span>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="opacity-75">Ambient Light</span>
                  <span className="font-mono opacity-65">{lighting.ambientIntensity.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="2"
                  step="0.05"
                  value={lighting.ambientIntensity}
                  onChange={(e) => onLightingChange({ ambientIntensity: Number(e.target.value) })}
                  className={`studio-slider ${sliderTrack}`}
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="opacity-75">Key Directional</span>
                  <span className="font-mono opacity-65">{lighting.directionalIntensity.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="4"
                  step="0.05"
                  value={lighting.directionalIntensity}
                  onChange={(e) => onLightingChange({ directionalIntensity: Number(e.target.value) })}
                  className={`studio-slider ${sliderTrack}`}
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="opacity-75">Exposure</span>
                  <span className="font-mono opacity-65">{lighting.exposure.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min="0.4"
                  max="2"
                  step="0.05"
                  value={lighting.exposure}
                  onChange={(e) => onLightingChange({ exposure: Number(e.target.value) })}
                  className={`studio-slider ${sliderTrack}`}
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'material' && (
          <div className="space-y-5">
            {/* Finish Presets */}
            <div className="space-y-2.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider opacity-60">
                Material Finish
              </span>
              <div className="grid grid-cols-3 gap-2">
                {MATERIAL_PRESETS.map((preset) => {
                  const active = material.preset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        onMaterialChange({
                          preset: preset.id,
                          color: preset.color || material.color,
                          roughness: preset.roughness,
                          metalness: preset.metalness,
                        })
                      }
                      className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border p-2 transition ${
                        active
                          ? 'border-blue-500 bg-blue-600/10 ring-1 ring-blue-500/40'
                          : `${cardBg} hover:border-blue-500/50`
                      }`}
                    >
                      <span
                        className="h-8 w-8 rounded-full border border-black/15 shadow-inner"
                        style={{ background: preset.swatch }}
                      />
                      <span className="text-[10px] font-semibold">{preset.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Base Color Override */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider opacity-60">
                  Color Tint
                </span>
                <span className="font-mono text-[11px] uppercase opacity-70">{material.color}</span>
              </div>
              <div className="flex items-center gap-2">
                <label className="flex h-8 w-10 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-black/15">
                  <input
                    type="color"
                    value={material.color}
                    onChange={(e) =>
                      onMaterialChange({
                        color: e.target.value,
                        preset: material.preset === 'original' ? 'matte-clay' : material.preset,
                      })
                    }
                    className="studio-color h-full w-full"
                    aria-label="Pick material tint color"
                  />
                </label>
                <div className="grid flex-1 grid-cols-4 gap-1.5">
                  {COLOR_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() =>
                        onMaterialChange({
                          color: hex,
                          preset: material.preset === 'original' ? 'matte-clay' : material.preset,
                        })
                      }
                      className={`h-6 cursor-pointer rounded-md border transition hover:scale-105 ${
                        material.color.toLowerCase() === hex.toLowerCase()
                          ? 'ring-2 ring-blue-500 border-white'
                          : isDark
                          ? 'border-white/25'
                          : 'border-black/15'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* PBR Roughness / Metalness */}
            <div className="space-y-3">
              <span className="text-[11px] font-semibold uppercase tracking-wider opacity-60">
                PBR Surface
              </span>
              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="opacity-75">Roughness</span>
                  <span className="font-mono opacity-65">{material.roughness.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min="0.02"
                  max="1"
                  step="0.02"
                  value={material.roughness}
                  onChange={(e) =>
                    onMaterialChange({
                      roughness: Number(e.target.value),
                      preset: material.preset === 'original' ? 'matte-clay' : material.preset,
                    })
                  }
                  className={`studio-slider ${sliderTrack}`}
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="opacity-75">Metalness</span>
                  <span className="font-mono opacity-65">{material.metalness.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.02"
                  value={material.metalness}
                  onChange={(e) =>
                    onMaterialChange({
                      metalness: Number(e.target.value),
                      preset: material.preset === 'original' ? 'brushed-steel' : material.preset,
                    })
                  }
                  className={`studio-slider ${sliderTrack}`}
                />
              </div>
            </div>

            {/* Custom Texture Map Upload */}
            <div className="space-y-2 border-t border-current/10 pt-4">
              <span className="text-[11px] font-semibold uppercase tracking-wider opacity-60">
                Custom Albedo Texture
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => texInputRef.current?.click()}
                  className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed px-3 py-2.5 text-xs font-semibold transition hover:border-blue-500 hover:bg-blue-600/6 ${
                    isDark ? 'border-white/20' : 'border-slate-900/20'
                  }`}
                >
                  <ImagePlus className="h-4 w-4 text-blue-500" />
                  <span>{hasCustomTexture ? 'Replace Image' : 'Upload Texture'}</span>
                </button>
                {hasCustomTexture && (
                  <button
                    type="button"
                    onClick={onClearTexture}
                    title="Clear custom texture"
                    className="flex cursor-pointer items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/10 px-2.5 text-rose-500 hover:bg-rose-500 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              <input
                ref={texInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onUploadTexture(file);
                  e.target.value = '';
                }}
              />
              <p className="text-[10px] opacity-55">
                Apply any PNG/JPG pattern directly over the model UVs.
              </p>
            </div>
          </div>
        )}

        {activeTab === 'hotspots' && (
          <div className="space-y-4">
            <button
              type="button"
              onClick={onToggleHotspotMode}
              className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                hotspotMode
                  ? 'bg-blue-600 text-white shadow-sm'
                  : isDark
                  ? 'bg-white/10 text-slate-100 hover:bg-white/15'
                  : 'bg-slate-900/6 text-slate-800 hover:bg-slate-900/10'
              }`}
            >
              <MapPinPlus className="h-4 w-4" />
              <span>{hotspotMode ? 'Click anywhere on model to pin…' : 'Place New Hotspot'}</span>
            </button>

            <div className="space-y-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider opacity-60">
                Annotations ({hotspots.length})
              </span>
              {hotspots.length === 0 ? (
                <div className={`rounded-xl border border-dashed p-4 text-center text-xs opacity-60 ${isDark ? 'border-white/15' : 'border-slate-900/15'}`}>
                  Enable &ldquo;Place New Hotspot&rdquo; and click any surface on the 3D product to add a callout.
                </div>
              ) : (
                <div className="space-y-2">
                  {hotspots.map((hs, index) => {
                    const isActive = activeHotspotId === hs.id;
                    const isEditing = editingId === hs.id;
                    return (
                      <div
                        key={hs.id}
                        className={`rounded-xl border p-2.5 transition ${
                          isActive ? 'border-blue-500 bg-blue-600/8' : cardBg
                        }`}
                      >
                        {isEditing ? (
                          <div className="space-y-2">
                            <input
                              type="text"
                              value={hs.title}
                              onChange={(e) => onUpdateHotspot(hs.id, { title: e.target.value })}
                              placeholder="Title"
                              maxLength={80}
                              className={`w-full rounded-lg border px-2.5 py-1.5 text-xs outline-none ${inputClass}`}
                            />
                            <textarea
                              rows={2}
                              value={hs.description}
                              onChange={(e) => onUpdateHotspot(hs.id, { description: e.target.value })}
                              placeholder="Annotation description…"
                              maxLength={400}
                              className={`w-full resize-none rounded-lg border px-2.5 py-1.5 text-[11px] outline-none ${inputClass}`}
                            />
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="cursor-pointer rounded-lg bg-blue-600 px-2.5 py-1 text-[10px] font-semibold text-white"
                            >
                              Done
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-start gap-2.5">
                            <button
                              type="button"
                              onClick={() => onFocusHotspot(hs)}
                              className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full bg-blue-600 text-[10px] font-bold text-white"
                            >
                              {index + 1}
                            </button>
                            <div
                              onClick={() => onFocusHotspot(hs)}
                              className="min-w-0 flex-1 cursor-pointer"
                            >
                              <p className="truncate text-xs font-semibold">{hs.title}</p>
                              {hs.description && (
                                <p className="mt-0.5 line-clamp-2 text-[10px] opacity-65">
                                  {hs.description}
                                </p>
                              )}
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setEditingId(hs.id)}
                                className="cursor-pointer rounded px-1.5 py-0.5 text-[10px] font-medium opacity-60 hover:opacity-100"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteHotspot(hs.id)}
                                className="cursor-pointer rounded p-1 opacity-50 hover:bg-rose-500/15 hover:text-rose-500 hover:opacity-100"
                                aria-label="Delete hotspot"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'saved' && (
          <SavedConfigsTab
            isDark={isDark}
            dbConnected={dbConnected}
            savedConfigs={savedConfigs}
            uploadedModels={uploadedModels}
            isLoading={isLoadingSaved}
            isSaving={isSavingConfig}
            onSaveConfig={onSaveConfig}
            onLoadConfig={onLoadConfig}
            onDeleteConfig={onDeleteConfig}
            onRefresh={onRefreshSaved}
            onSelectUploadedModel={onSelectUploadedModel}
            onDeleteUploadedModel={onDeleteUploadedModel}
            currentModelUrl={activeModelUrl}
          />
        )}
      </div>
    </aside>
  );
}
