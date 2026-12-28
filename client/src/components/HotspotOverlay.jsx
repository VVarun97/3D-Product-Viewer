import { X } from 'lucide-react';

/**
 * Renders 2D projected hotspot pins directly over the WebGL canvas.
 * Positions are updated imperatively via pinRefs in the Three.js rAF loop
 * so orbiting remains buttery 60fps with zero React re-renders.
 */
export function HotspotOverlay({
  hotspots,
  pinRefs,
  activeHotspotId,
  onSelectHotspot,
  onCloseCard,
  isDark,
}) {
  if (!hotspots.length) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
      {hotspots.map((hotspot, index) => {
        const isActive = activeHotspotId === hotspot.id;
        return (
          <div
            key={hotspot.id}
            ref={(el) => {
              if (el) pinRefs.current.set(hotspot.id, el);
              else pinRefs.current.delete(hotspot.id);
            }}
            className="pointer-events-auto absolute top-0 left-0 will-change-transform"
            style={{ opacity: 0, transform: 'translate(-9999px, -9999px)' }}
          >
            <button
              type="button"
              onClick={() => onSelectHotspot(hotspot)}
              className={`relative -translate-x-1/2 -translate-y-1/2 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border-2 text-[11px] font-bold shadow-lg transition-transform hover:scale-110 ${
                isActive
                  ? 'border-white bg-blue-600 text-white scale-110'
                  : 'hotspot-pulse border-white bg-slate-900/85 text-white hover:bg-blue-600'
              }`}
              aria-label={`Hotspot ${index + 1}: ${hotspot.title}`}
            >
              {index + 1}
            </button>

            {isActive && (
              <div
                className={`absolute left-5 top-0 w-60 -translate-y-1/2 rounded-xl border p-3 shadow-2xl backdrop-blur-md ${
                  isDark
                    ? 'border-white/15 bg-slate-900/90 text-slate-100'
                    : 'border-slate-900/12 bg-white/94 text-slate-900'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-blue-600 text-[9px] font-bold text-white">
                      {index + 1}
                    </span>
                    <h4 className="text-xs font-semibold leading-tight">{hotspot.title}</h4>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onCloseCard();
                    }}
                    className="cursor-pointer rounded p-0.5 opacity-60 transition hover:opacity-100"
                    aria-label="Close annotation"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                {hotspot.description && (
                  <p className="mt-1.5 text-[11px] leading-relaxed opacity-75">
                    {hotspot.description}
                  </p>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
