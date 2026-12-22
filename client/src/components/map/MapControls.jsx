/**
 * MapControls.jsx
 *
 * Floating canvas control overlay (+, -, Fit map, Reset, Focus mode toggle).
 */

import { memo } from 'react'
import { ZoomIn, ZoomOut, Maximize, RotateCcw, Target } from 'lucide-react'

function MapControlsComponent({
  zoom,
  focusMode,
  onZoomIn,
  onZoomOut,
  onFitToScreen,
  onReset,
  onToggleFocusMode,
}) {
  return (
    <div className="absolute bottom-4 left-4 z-20 flex items-center gap-1 p-1.5 rounded-full bg-white/90 backdrop-blur-xl border border-[#cfe2fb] shadow-[0_12px_30px_-16px_rgba(17,70,184,0.45)] select-none">
      {/* Zoom in */}
      <button
        type="button"
        onClick={onZoomIn}
        className="p-1.5 rounded-full text-[#35507f] hover:text-[#0a2a72] hover:bg-[#e3efff] transition-colors"
        title="Zoom in (+)"
        aria-label="Zoom in"
      >
        <ZoomIn className="h-4 w-4" strokeWidth={1.75} />
      </button>

      {/* Zoom display */}
      <span className="font-semibold text-[11px] px-1 text-[#0a2a72] min-w-[38px] text-center tabular-nums">
        {Math.round(zoom * 100)}%
      </span>

      {/* Zoom out */}
      <button
        type="button"
        onClick={onZoomOut}
        className="p-1.5 rounded-full text-[#35507f] hover:text-[#0a2a72] hover:bg-[#e3efff] transition-colors"
        title="Zoom out (-)"
        aria-label="Zoom out"
      >
        <ZoomOut className="h-4 w-4" strokeWidth={1.75} />
      </button>

      <div className="w-[1px] h-4 bg-[#cfe2fb] mx-0.5" />

      {/* Fit whole map to screen */}
      <button
        type="button"
        onClick={onFitToScreen}
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-semibold text-[#1146b8] bg-[#e3efff]/70 hover:bg-[#e3efff] transition-colors"
        title="Fit whole map to screen (0)"
        aria-label="Fit entire map to screen"
      >
        <Maximize className="h-3.5 w-3.5" strokeWidth={1.75} />
        <span>Fit</span>
      </button>

      {/* Reset & re-center */}
      <button
        type="button"
        onClick={onReset}
        className="p-1.5 rounded-full text-[#35507f] hover:text-[#0a2a72] hover:bg-[#e3efff] transition-colors"
        title="Reset and re-center map (0)"
        aria-label="Reset and re-center map"
      >
        <RotateCcw className="h-4 w-4" strokeWidth={1.75} />
      </button>

      <div className="w-[1px] h-4 bg-[#cfe2fb] mx-0.5" />

      {/* Focus mode toggle */}
      <button
        type="button"
        onClick={onToggleFocusMode}
        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-semibold tabular-nums transition-all ${
          focusMode
            ? 'text-white shadow-[0_6px_14px_-6px_rgba(17,70,184,0.8)]'
            : 'text-[#35507f] hover:text-[#0a2a72] hover:bg-[#e3efff]'
        }`}
        style={
          focusMode
            ? { background: 'linear-gradient(160deg, #5aa6f7 0%, #1146b8 100%)' }
            : undefined
        }
        title="Focus mode (F): auto-expand only the current incomplete phase"
        aria-label={`Toggle focus mode, currently ${focusMode ? 'on' : 'off'}`}
      >
        <Target className="h-3.5 w-3.5" strokeWidth={1.75} />
        <span className="hidden sm:inline">Focus</span>
      </button>
    </div>
  )
}

export const MapControls = memo(MapControlsComponent)
