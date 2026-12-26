import { useState, useEffect, useCallback, useMemo, lazy, Suspense } from 'react'
import {
  ArrowLeft,
  RotateCcw,
  CheckCircle2,
  Map as MapIcon,
  List as ListIcon,
  Share2,
  Award,
  ExternalLink,
} from 'lucide-react'
import PhaseCard from './PhaseCard'
import FieldIcon from './FieldIcon'
import RoadmapMap from './map/RoadmapMap'
import { useProgress } from '../contexts/ProgressContext'
import { useAuth } from '../contexts/AuthContext'
import { HighlightText } from '../lib/highlight'
import { loadUiPrefs, saveUiPrefs } from '../lib/progressStorage'
import { getShareStats } from '../lib/shareStats'

const ShareModal = lazy(() => import('./share/ShareModal'))

function parseWeeks(str = '') {
  const m = String(str).match(/(\d+)\s*[–-]\s*(\d+)/)
  if (m) return [Number(m[1]), Number(m[2])]
  const n = String(str).match(/(\d+)/)
  return n ? [Number(n[1]), Number(n[1])] : [0, 0]
}

function getDurationLabel(field) {
  const [lo, hi] = (field?.phases ?? []).reduce(
    ([a, b], p) => {
      const [x, y] = parseWeeks(p.duration)
      return [a + x, b + y]
    },
    [0, 0]
  )
  if (lo === 0 && hi === 0) return ''
  return lo === hi ? `${lo} weeks` : `${lo}–${hi} weeks`
}

export default function RoadmapView({ field, onBack, searchQuery = '', missingSkills = [] }) {
  const { user } = useAuth()
  const { completed, getFieldProgress, resetField, setLastVisited } = useProgress()
  const [confirmingReset, setConfirmingReset] = useState(false)
  const [isShareOpen, setIsShareOpen] = useState(false)

  const shareStats = useMemo(() => getShareStats(field, completed), [field, completed])

  const paidCourses = useMemo(() => {
    if (!Array.isArray(field?.paidCourses)) return []
    return [...field.paidCourses].sort((a, b) => Number(!!b.recommended) - Number(!!a.recommended))
  }, [field])

  // Default to Map on screens >=640px, List on <640px
  const [viewMode, setViewMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth < 640 ? 'list' : 'map'
    }
    return 'map'
  })

  // Load user's saved UI preference (refreshes when user signs in/out)
  useEffect(() => {
    let mounted = true
    loadUiPrefs(user?.id || 'guest').then((prefs) => {
      if (mounted && prefs?.viewMode) {
        setViewMode(prefs.viewMode)
      }
    })
    return () => {
      mounted = false
    }
  }, [user?.id])

  const handleViewChange = useCallback((mode) => {
    setViewMode(mode)
    saveUiPrefs({ viewMode: mode })
  }, [])

  // Track as last visited field
  useEffect(() => {
    if (field?.id) {
      setLastVisited(field.id)
    }
  }, [field?.id, setLastVisited])

  if (!field) return null

  const phaseCount = field.phases?.length || 0
  const resourceCount =
    field.phases?.reduce((sum, p) => sum + (p.resources?.length || 0), 0) || 0
  const durationLabel = getDurationLabel(field)

  const { done, total, percent } = getFieldProgress(field)
  const isComplete = total > 0 && done === total

  const handleReset = () => {
    resetField(field.id)
    setConfirmingReset(false)
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Back button & Title header */}
      <div className="pb-6 border-b border-[#cfe2fb]/80">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1146b8] bg-white/80 hover:bg-white border border-[#cfe2fb] hover:border-[#5aa6f7] py-1.5 px-3.5 rounded-full shadow-[0_8px_20px_-14px_rgba(17,70,184,0.4)] transition-all mb-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d6fe0]"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2} />
          All roadmaps
        </button>

        <div className="flex items-start sm:items-center justify-between gap-4 flex-wrap mb-3">
          <div className="flex items-center gap-3.5">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-[0_8px_20px_-8px_rgba(17,70,184,0.8)] shrink-0"
              style={{ background: 'linear-gradient(160deg, #5aa6f7 0%, #1146b8 100%)' }}
            >
              <FieldIcon fieldId={field.id} className="h-6 w-6" />
            </div>
            <h1
              className="font-display text-3xl sm:text-4xl font-bold text-[#0a2a72] tracking-tight"
              style={{ letterSpacing: '-0.03em' }}
            >
              <HighlightText text={field.name} query={searchQuery} />
            </h1>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {/* View Mode Switcher: Map | List */}
            <div className="inline-flex rounded-full border border-[#cfe2fb] p-1 bg-white/80 backdrop-blur-md shadow-[0_8px_24px_-16px_rgba(17,70,184,0.4)] text-xs font-semibold tabular-nums">
              <button
                type="button"
                onClick={() => handleViewChange('map')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full transition-all ${
                  viewMode === 'map'
                    ? 'text-white shadow-[0_6px_14px_-6px_rgba(17,70,184,0.85)]'
                    : 'text-[#35507f] hover:text-[#0a2a72]'
                }`}
                style={
                  viewMode === 'map'
                    ? { background: 'linear-gradient(160deg, #5aa6f7 0%, #1146b8 100%)' }
                    : undefined
                }
                title="Interactive Forge map view"
                aria-pressed={viewMode === 'map'}
              >
                <MapIcon className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Map</span>
              </button>
              <button
                type="button"
                onClick={() => handleViewChange('list')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full transition-all ${
                  viewMode === 'list'
                    ? 'text-white shadow-[0_6px_14px_-6px_rgba(17,70,184,0.85)]'
                    : 'text-[#35507f] hover:text-[#0a2a72]'
                }`}
                style={
                  viewMode === 'list'
                    ? { background: 'linear-gradient(160deg, #5aa6f7 0%, #1146b8 100%)' }
                    : undefined
                }
                title="Vertical accordion list view"
                aria-pressed={viewMode === 'list'}
              >
                <ListIcon className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>List</span>
              </button>
            </div>

            {/* Share progress button */}
            {shareStats.topicsDone >= 1 && (
              <button
                type="button"
                onClick={() => setIsShareOpen(true)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold py-2 px-3.5 rounded-full border border-[#cfe2fb] bg-white/80 text-[#0a2a72] hover:border-[#5aa6f7] hover:text-[#1146b8] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1d6fe0]"
                title="Share your progress card"
              >
                <Share2 className="h-3.5 w-3.5 text-[#1146b8]" strokeWidth={1.75} />
                <span>Share progress</span>
              </button>
            )}

            {/* Reset progress button with confirmation step */}
            {done > 0 && (
              <div>
                {confirmingReset ? (
                  <div className="flex items-center gap-2 p-1 bg-white/90 rounded-full border border-[#cfe2fb]">
                    <span className="text-[11px] text-[#35507f] px-2 font-medium tabular-nums">
                      Reset progress?
                    </span>
                    <button
                      onClick={handleReset}
                      className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-red-600 text-white hover:bg-red-700 transition-colors"
                    >
                      Confirm
                    </button>
                    <button
                      onClick={() => setConfirmingReset(false)}
                      className="text-[11px] px-2.5 py-1 rounded-full text-[#35507f] hover:text-[#0a2a72] transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setConfirmingReset(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4a6490] hover:text-red-600 py-2 px-3 rounded-full border border-[#cfe2fb] bg-white/80 hover:border-red-300 transition-colors"
                    title="Reset completed milestones for this track"
                  >
                    <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Reset
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <p className="text-sm sm:text-base text-[#35507f] leading-relaxed max-w-2xl mb-4">
          <HighlightText text={field.desc} query={searchQuery} />
        </p>

        {/* Meta pills matching TracksGrid */}
        <div className="flex items-center gap-2 flex-wrap text-xs font-semibold text-[#1146b8] tabular-nums">
          <span className="rounded-full bg-[#e3efff] px-3 py-1">
            {phaseCount} {phaseCount === 1 ? 'phase' : 'phases'}
          </span>
          <span className="rounded-full bg-[#e3efff] px-3 py-1">
            {total} topics
          </span>
          <span className="rounded-full bg-[#e3efff] px-3 py-1">
            {resourceCount} curated links
          </span>
          {durationLabel && (
            <span className="rounded-full bg-[#e3efff] px-3 py-1">
              {durationLabel}
            </span>
          )}
        </div>
      </div>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* VIEW SWITCH: MAP VIEW vs LIST VIEW                            */}
      {/* ───────────────────────────────────────────────────────────── */}
      {viewMode === 'map' ? (
        <RoadmapMap
          field={field}
          searchQuery={searchQuery}
          missingSkills={missingSkills}
          onSwitchToList={() => handleViewChange('list')}
        />
      ) : (
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Overall Progress Summary Bar */}
          <div className="p-5 sm:p-6 rounded-3xl bg-white/75 backdrop-blur-md border border-[#cfe2fb] shadow-[0_18px_40px_-26px_rgba(17,70,184,0.45)]">
            <div className="flex items-center justify-between gap-2 flex-wrap mb-2.5">
              <div className="flex items-center gap-2">
                <span className="font-display text-sm font-semibold text-[#0a2a72]">
                  Overall roadmap progress
                </span>
                {isComplete && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold tabular-nums px-2.5 py-0.5 rounded-full bg-[#1146b8] text-white">
                    <CheckCircle2 className="h-3 w-3 stroke-[2]" />
                    100% Completed
                  </span>
                )}
              </div>
              <div className="text-xs font-medium tabular-nums text-[#4a6490]">
                <span className="font-semibold text-[#0a2a72]">{done}</span>/{total} topics (
                <span className="font-semibold text-[#1146b8]">{percent}%</span>)
              </div>
            </div>

            <div className="w-full bg-[#e3efff] h-2.5 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-[width] duration-300 ease-out motion-reduce:transition-none"
                style={{
                  width: `${percent}%`,
                  background: 'linear-gradient(90deg, #5aa6f7 0%, #1146b8 100%)',
                }}
              />
            </div>
          </div>

          {/* Phase Timeline */}
          <div className="space-y-4">
            {field.phases?.map((phase, index) => (
              <PhaseCard
                key={phase.id}
                phase={phase}
                index={index}
                searchQuery={searchQuery}
                missingSkills={missingSkills}
              />
            ))}
          </div>

          {/* Optional Paid Specialization Courses (keeps List view parity with Map view FinalNode) */}
          {paidCourses.length > 0 && (
            <section className="p-5 sm:p-6 rounded-3xl bg-white/75 backdrop-blur-md border border-[#cfe2fb] shadow-[0_18px_40px_-26px_rgba(17,70,184,0.45)] space-y-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#0a2a72]">
                  Level up: Optional paid courses
                </h2>
                <p className="text-xs sm:text-sm text-[#4a6490] mt-1 leading-relaxed">
                  Optional low-cost courses and certifications to deepen your skills after completing the free path above.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {paidCourses.map((c, idx) => {
                  const isRecommended = c.recommended === true
                  return (
                    <div
                      key={c.url || idx}
                      className={`p-4 rounded-2xl border bg-white/85 flex flex-col justify-between gap-3 ${
                        isRecommended ? 'border-[#5aa6f7]/70' : 'border-[#cfe2fb]/80'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap mb-1">
                              <span className="text-[10px] font-semibold uppercase tracking-[0.04em] text-[#1146b8]">
                                {c.platform || 'Course'}
                              </span>
                              {isRecommended && (
                                <span
                                  title={c.recommendedReason || 'Top community-reviewed pick'}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#e3efff] text-[#1146b8]"
                                >
                                  <Award className="h-3 w-3" strokeWidth={1.75} />
                                  <span>Top recommendation</span>
                                </span>
                              )}
                            </div>
                            <h3 className="font-display text-sm font-semibold text-[#0a2a72]">
                              {c.title}
                            </h3>
                            {c.instructor && (
                              <p className="text-xs text-[#4a6490] mt-0.5">
                                Instructor: {c.instructor}
                              </p>
                            )}
                          </div>
                          {c.url && (
                            <a
                              href={c.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-2 rounded-xl border border-[#cfe2fb] bg-[#e3efff]/60 hover:bg-[#e3efff] text-[#1146b8] transition-colors flex-shrink-0"
                              aria-label={`Open ${c.title}`}
                            >
                              <ExternalLink className="h-4 w-4" strokeWidth={1.75} />
                            </a>
                          )}
                        </div>

                        {c.bestFor && (
                          <p className="text-xs text-[#35507f]">
                            <span className="font-semibold text-[#0a2a72]">Best for: </span>
                            {c.bestFor}
                          </p>
                        )}
                        {c.whyThis && (
                          <p className="text-xs text-[#35507f]">
                            <span className="font-semibold text-[#0a2a72]">Why this: </span>
                            {c.whyThis}
                          </p>
                        )}
                        {c.freeAlternative && (
                          <p className="text-xs text-[#4a6490]">
                            <span className="font-semibold text-[#0a2a72]">Free alternative: </span>
                            {c.freeAlternative}
                          </p>
                        )}
                      </div>

                      {(c.rating || c.priceChecked || c.note) && (
                        <div className="pt-2.5 border-t border-[#cfe2fb]/60 space-y-1 text-[11px] font-medium tabular-nums text-[#4a6490]">
                          {c.rating && <div>Rating: {c.rating}</div>}
                          {c.priceChecked && (
                            <div className="text-[#1146b8] font-semibold">
                              Price: {c.priceChecked}
                              {c.checkedOn ? ` (checked ${c.checkedOn})` : ''}
                            </div>
                          )}
                          {c.note && <div className="font-normal text-[#4a6490]">{c.note}</div>}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </section>
          )}

          {/* End Note */}
          <div className="p-5 sm:p-6 rounded-3xl bg-white/75 backdrop-blur-md border border-[#cfe2fb] shadow-[0_18px_40px_-26px_rgba(17,70,184,0.45)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-sm font-semibold text-[#0a2a72] mb-1">
                Self-paced progression
              </h3>
              <p className="text-xs text-[#4a6490] leading-relaxed">
                Begin with Phase 01. Complete milestones sequentially before advancing to subsequent phases.
              </p>
            </div>
            <button
              onClick={onBack}
              className="inline-flex items-center justify-center px-5 py-2.5 text-xs font-semibold rounded-full text-white shadow-[0_10px_24px_-10px_rgba(17,70,184,0.85)] hover:brightness-110 transition-all flex-shrink-0"
              style={{ background: 'linear-gradient(160deg, #5aa6f7 0%, #1146b8 100%)' }}
            >
              Explore other tracks
            </button>
          </div>
        </div>
      )}

      {isShareOpen && (
        <Suspense fallback={null}>
          <ShareModal
            isOpen={isShareOpen}
            onClose={() => setIsShareOpen(false)}
            field={field}
            stats={shareStats}
          />
        </Suspense>
      )}
    </div>
  )
}
