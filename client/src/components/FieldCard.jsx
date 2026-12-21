import { Link } from 'react-router-dom'
import { ArrowRight, CheckCircle2 } from 'lucide-react'
import FieldIcon from './FieldIcon'
import { useProgress } from '../contexts/ProgressContext'
import { HighlightText } from '../lib/highlight'

export default function FieldCard({ field, onClick, searchQuery = '' }) {
  const { getFieldProgress } = useProgress()
  const { done, total, percent } = getFieldProgress(field)
  const isComplete = total > 0 && done === total

  const phaseCount = field.phases?.length || 0
  const matchingPhases = field._matchMeta?.matchingPhaseLabels || []

  return (
    <Link
      to={`/tracks/${field.id}`}
      onClick={() => onClick?.(field)}
      className="group w-full text-left bg-white/75 backdrop-blur-md rounded-3xl border border-[#cfe2fb] p-6 shadow-[0_18px_40px_-26px_rgba(17,70,184,0.45)] hover:border-[#5aa6f7] hover:bg-white transition-all duration-150 flex flex-col justify-between focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1d6fe0] focus-visible:ring-offset-2"
    >
      <div>
        {/* Top: Icon + phase count & completion badge */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-[0_8px_20px_-8px_rgba(17,70,184,0.8)]"
            style={{ background: 'linear-gradient(160deg, #5aa6f7 0%, #1146b8 100%)' }}
          >
            <FieldIcon fieldId={field.id} className="h-6 w-6" />
          </div>

          <div className="flex items-center gap-1.5">
            {isComplete && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold tabular-nums px-2.5 py-0.5 rounded-full bg-[#1146b8] text-white">
                <CheckCircle2 className="h-3 w-3 stroke-[2]" />
                Done
              </span>
            )}
            <span className="text-xs font-medium text-[#1146b8] bg-[#e3efff] px-2.5 py-0.5 rounded-full tabular-nums">
              {phaseCount} {phaseCount === 1 ? 'phase' : 'phases'}
            </span>
          </div>
        </div>

        {/* Title */}
        <h3
          className="font-display text-xl font-semibold text-[#0a2a72] mb-1.5"
          style={{ letterSpacing: '-0.015em' }}
        >
          <HighlightText text={field.name} query={searchQuery} />
        </h3>

        {/* Description */}
        <p className="text-[0.9rem] text-[#4a6490] leading-relaxed line-clamp-2 mb-4">
          <HighlightText text={field.desc} query={searchQuery} />
        </p>

        {/* Search match badge if matching within sub-phases */}
        {matchingPhases.length > 0 && searchQuery && (
          <div className="mb-4 text-[11px] flex items-center gap-1.5 flex-wrap">
            <span className="text-[#4a6490]">Matches in:</span>
            <span className="font-semibold tabular-nums text-[#1146b8] bg-[#e3efff] px-2 py-0.5 rounded-full">
              {matchingPhases.slice(0, 3).join(', ')}
              {matchingPhases.length > 3 && ` +${matchingPhases.length - 3}`}
            </span>
          </div>
        )}

        {/* Progress Bar & Status */}
        <div className="mb-4">
          <div className="flex items-center justify-between text-[11px] font-medium mb-1.5 tabular-nums">
            <span className={percent > 0 ? 'text-[#1146b8] font-semibold' : 'text-[#4a6490]'}>
              {percent}% complete
            </span>
            <span className="text-[#4a6490]">
              {done}/{total} topics
            </span>
          </div>
          <div className="w-full bg-[#e3efff] h-2 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-[width] duration-300 ease-out motion-reduce:transition-none"
              style={{
                width: `${percent}%`,
                background: 'linear-gradient(90deg, #5aa6f7 0%, #1146b8 100%)',
              }}
            />
          </div>
        </div>
      </div>

      {/* Footer link row */}
      <div className="pt-3.5 border-t border-[#cfe2fb]/70 flex items-center justify-between text-xs">
        <span className="font-medium text-[#4a6490] tabular-nums">
          {total} topics
        </span>
        <span className="inline-flex items-center gap-1 font-semibold text-[#1146b8] group-hover:text-[#0a2a72] transition-colors">
          View roadmap
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" strokeWidth={1.75} />
        </span>
      </div>
    </Link>
  )
}
