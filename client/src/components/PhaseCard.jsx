import { useState, useMemo } from 'react'
import { ChevronDown, Check, StickyNote } from 'lucide-react'
import { useProgress } from '../contexts/ProgressContext'
import { useUiPrefs } from '../contexts/UiPrefsContext'
import { getTopicId } from '../lib/topicId'
import { HighlightText } from '../lib/highlight'
import { hasLangResources, filterAndSortResourcesWithMeta } from '../lib/resourceUtils'
import ResourceCard from './ResourceCard'
import TopicNoteEditor from './TopicNoteEditor'
import PhaseProjectCard from './PhaseProjectCard'

const LEVEL_STYLES = {
  beginner: {
    label: 'Beginner',
    badge: 'bg-[#e3efff] text-[#1146b8]',
  },
  intermediate: {
    label: 'Intermediate',
    badge: 'bg-[#d8e8ff] text-[#0a2a72]',
  },
  advanced: {
    label: 'Advanced',
    badge: 'bg-[#1146b8] text-white',
  },
}

export default function PhaseCard({ phase, index, searchQuery = '' }) {
  const { completed, topicNotes, toggleTopic, getPhaseProgress } = useProgress()
  const { langFilter, setLangFilter } = useUiPrefs()
  const [userExpanded, setUserExpanded] = useState(null)
  const [openNoteTopicId, setOpenNoteTopicId] = useState(null)

  const hasLangField = useMemo(
    () => hasLangResources(phase.resources),
    [phase.resources]
  )

  const { resources: displayedResources, fellBackToAll } = useMemo(
    () => filterAndSortResourcesWithMeta(phase.resources, langFilter),
    [phase.resources, langFilter]
  )

  const level = LEVEL_STYLES[phase.level] || LEVEL_STYLES.beginner
  const formattedIndex = String(index + 1).padStart(2, '0')

  // Calculate phase progress
  const { done, total, percent } = getPhaseProgress(phase)
  const isAllDone = total > 0 && done === total

  // Determine if the search query matches within this phase
  const hasSearchMatch = useMemo(() => {
    if (!searchQuery || !searchQuery.trim()) return false
    const q = searchQuery.trim().toLowerCase()
    if (phase.name?.toLowerCase().includes(q)) return true
    if (phase.desc?.toLowerCase().includes(q)) return true
    if (
      phase.topics?.some(
        (t) => t.name?.toLowerCase().includes(q) || t.detail?.toLowerCase().includes(q)
      )
    )
      return true
    if (phase.resources?.some((r) => r.label?.toLowerCase().includes(q))) return true
    return false
  }, [phase, searchQuery])

  // Derive expanded state without synchronous setState inside an effect
  const expanded = userExpanded !== null ? userExpanded : (hasSearchMatch || index === 0)

  return (
    <div className="bg-white/75 backdrop-blur-md border border-[#cfe2fb] rounded-3xl overflow-hidden shadow-[0_18px_40px_-26px_rgba(17,70,184,0.45)] transition-colors">
      {/* Clickable Header */}
      <button
        onClick={() => setUserExpanded(!expanded)}
        className="w-full p-5 sm:p-6 text-left hover:bg-white/60 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1d6fe0] focus-visible:ring-inset"
        aria-expanded={expanded}
      >
        <div className="flex items-center gap-3.5 sm:gap-4">
          {/* Milestone Number Badge */}
          <div
            className="flex-shrink-0 w-10 h-10 rounded-2xl flex items-center justify-center text-xs font-semibold text-white tabular-nums shadow-[0_8px_18px_-8px_rgba(17,70,184,0.8)]"
            style={{ background: 'linear-gradient(160deg, #5aa6f7 0%, #1146b8 100%)' }}
          >
            {formattedIndex}
          </div>

          {/* Phase title & meta */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <h3
                className="font-display text-base sm:text-lg font-semibold text-[#0a2a72] truncate"
                style={{ letterSpacing: '-0.015em' }}
              >
                <HighlightText text={phase.name} query={searchQuery} />
              </h3>

              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold tabular-nums ${level.badge}`}
              >
                {level.label}
              </span>

              {isAllDone && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold tabular-nums bg-[#1146b8] text-white">
                  <Check className="h-3 w-3 stroke-[2.2]" />
                  Completed
                </span>
              )}
            </div>

            <div className="flex items-center gap-2.5 text-xs font-medium text-[#4a6490] tabular-nums flex-wrap">
              <span>{phase.duration}</span>
              <span className="text-[#cfe2fb]">·</span>
              <span>
                {done}/{total} topics
              </span>
              {percent > 0 && (
                <>
                  <span className="text-[#cfe2fb]">·</span>
                  <span className="text-[#1146b8] font-semibold">{percent}%</span>
                </>
              )}
            </div>
          </div>

          {/* Chevron Indicator Badge */}
          <span
            className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl text-white shadow-[0_6px_14px_-6px_rgba(17,70,184,0.7)] transition-transform duration-150 ${
              expanded ? 'rotate-180' : ''
            }`}
            style={{ background: 'linear-gradient(160deg, #5aa6f7 0%, #1146b8 100%)' }}
          >
            <ChevronDown className="h-4 w-4" strokeWidth={2} />
          </span>
        </div>

        {/* Progress bar in phase header */}
        <div className="w-full bg-[#e3efff] h-1.5 rounded-full overflow-hidden mt-4">
          <div
            className="h-full rounded-full transition-[width] duration-300 ease-out motion-reduce:transition-none"
            style={{
              width: `${percent}%`,
              background: 'linear-gradient(90deg, #5aa6f7 0%, #1146b8 100%)',
            }}
          />
        </div>
      </button>

      {/* Expanded Phase Content */}
      {expanded && (
        <div className="border-t border-[#cfe2fb]/70 px-5 sm:px-6 py-5 space-y-6 bg-white/40">
          {/* Phase summary */}
          {phase.desc && (
            <p className="text-xs sm:text-sm text-[#35507f] leading-relaxed">
              <HighlightText text={phase.desc} query={searchQuery} />
            </p>
          )}

          {/* Topics to cover with checkboxes */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-display text-sm font-semibold text-[#0a2a72]">
                Topics to cover
              </h4>
              <span className="text-[11px] font-semibold text-[#1146b8] bg-[#e3efff] px-2.5 py-0.5 rounded-full tabular-nums">
                {done} of {total} completed
              </span>
            </div>

            <div className="space-y-2">
              {phase.topics?.map((topic, i) => {
                const topicId = getTopicId(phase.id, topic.name)
                const isDone = completed.has(topicId)
                const hasNote = Boolean(topicNotes?.[topicId])
                const noteOpen = openNoteTopicId === topicId

                return (
                  <div
                    key={i}
                    className={`rounded-2xl border overflow-hidden transition-colors ${
                      isDone
                        ? 'bg-[#e3efff]/60 border-[#5aa6f7]/50'
                        : 'bg-white/80 border-[#cfe2fb]/80 hover:border-[#5aa6f7]/60'
                    }`}
                  >
                    <div className="flex items-start gap-2 p-3.5">
                      <label className="flex-1 min-w-0 flex items-start gap-3 cursor-pointer select-none">
                        <div className="relative flex items-center justify-center mt-0.5 flex-shrink-0">
                          <input
                            type="checkbox"
                            checked={isDone}
                            onChange={() => toggleTopic(topicId)}
                            className="sr-only peer"
                            aria-label={`Mark topic "${topic.name}" as completed`}
                          />
                          <div className="w-4.5 h-4.5 rounded-md border border-[#5aa6f7] bg-white peer-checked:border-[#1146b8] peer-checked:bg-[#1146b8] peer-focus-visible:ring-2 peer-focus-visible:ring-[#1d6fe0] peer-focus-visible:ring-offset-2 flex items-center justify-center text-white transition-colors">
                            <Check
                              className={`h-3 w-3 stroke-[2.5] transition-opacity ${
                                isDone ? 'opacity-100' : 'opacity-0'
                              }`}
                            />
                          </div>
                        </div>

                        <div className="flex-1 min-w-0">
                          <p
                            className={`text-xs sm:text-sm font-semibold transition-colors ${
                              isDone ? 'line-through text-[#4a6490]' : 'text-[#0a2a72]'
                            }`}
                          >
                            <HighlightText text={topic.name} query={searchQuery} />
                          </p>
                          <p
                            className={`text-xs leading-relaxed mt-0.5 transition-colors ${
                              isDone ? 'text-[#4a6490]/75' : 'text-[#4a6490]'
                            }`}
                          >
                            <HighlightText text={topic.detail} query={searchQuery} />
                          </p>
                        </div>
                      </label>

                      <button
                        type="button"
                        onClick={() => setOpenNoteTopicId(noteOpen ? null : topicId)}
                        aria-expanded={noteOpen}
                        aria-label={hasNote ? `View or edit note for ${topic.name}` : `Add note for ${topic.name}`}
                        title={hasNote ? 'Edit personal note' : 'Add personal note'}
                        className={`p-1.5 rounded-xl border transition-colors shrink-0 ${
                          noteOpen || hasNote
                            ? 'border-[#5aa6f7]/70 bg-[#e3efff] text-[#1146b8]'
                            : 'border-transparent text-[#6a80a8] hover:text-[#1146b8] hover:bg-[#e3efff]/60'
                        }`}
                      >
                        <StickyNote className="h-3.5 w-3.5" strokeWidth={1.85} />
                      </button>
                    </div>

                    {noteOpen && (
                      <div className="px-3.5 pb-3.5 pt-1">
                        <TopicNoteEditor topicId={topicId} compact />
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {/* Curated Resources */}
          {phase.resources?.length > 0 && (
            <div>
              <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
                <h4 className="font-display text-sm font-semibold text-[#0a2a72]">
                  Curated resources
                </h4>

                {hasLangField && (
                  <div
                    role="group"
                    aria-label="Filter resources by language"
                    className="inline-flex rounded-full border border-[#cfe2fb] p-0.5 text-[11px] font-semibold tabular-nums bg-[#e3efff]/60"
                  >
                    {[
                      { id: 'all', label: 'All' },
                      { id: 'en', label: 'EN' },
                      { id: 'hi', label: 'HI' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setLangFilter(opt.id)}
                        aria-pressed={langFilter === opt.id}
                        className={`px-2.5 py-1 rounded-full transition-all ${
                          langFilter === opt.id
                            ? 'text-white shadow-[0_4px_10px_-4px_rgba(17,70,184,0.8)]'
                            : 'text-[#35507f] hover:text-[#0a2a72]'
                        }`}
                        style={
                          langFilter === opt.id
                            ? { background: 'linear-gradient(160deg, #5aa6f7 0%, #1146b8 100%)' }
                            : undefined
                        }
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {fellBackToAll && (
                <p className="text-[11px] text-[#4a6490] mb-2.5 px-3 py-2 rounded-xl bg-[#e3efff]/60 border border-[#cfe2fb]/80">
                  No {langFilter === 'hi' ? 'Hindi' : 'English'} links in this phase yet — showing all available resources.
                </p>
              )}

              <div className="space-y-2.5">
                {displayedResources.map((res, i) => (
                  <ResourceCard key={res.url || i} resource={res} searchQuery={searchQuery} />
                ))}
              </div>
            </div>
          )}

          {/* Proof-of-work project link for this phase */}
          <PhaseProjectCard phaseId={phase.id} phaseLabel={phase.label} />
        </div>
      )}
    </div>
  )
}
