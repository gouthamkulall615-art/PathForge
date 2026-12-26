/**
 * NodePanel.jsx
 *
 * Slide-in side panel (desktop) or bottom sheet (mobile) for inspection and actions.
 * - Shows topic name, detail, parent phase, "Mark as done" toggle, and curated resources.
 * - Optional language toggle ('en' | 'hi') if any resource contains a `lang` field.
 * - Shows phase details & progress stats when a Phase Hub is selected.
 * - Shows paid courses list when the Final "Level Up" node is selected.
 */

import { useEffect, useRef, useMemo } from 'react'
import {
  X,
  Check,
  ExternalLink,
  GraduationCap,
  Award,
} from 'lucide-react'
import { useProgress } from '../../contexts/ProgressContext'
import { useUiPrefs } from '../../contexts/UiPrefsContext'
import { getTopicId } from '../../lib/topicId'
import { hasLangResources, filterAndSortResourcesWithMeta } from '../../lib/resourceUtils'
import ResourceCard from '../ResourceCard'
import TopicNoteEditor from '../TopicNoteEditor'
import PhaseProjectCard from '../PhaseProjectCard'

export function NodePanel({ node, onClose }) {
  const { completed, toggleTopic } = useProgress()
  const { langFilter, setLangFilter } = useUiPrefs()
  const panelRef = useRef(null)

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  // Focus panel on open
  useEffect(() => {
    panelRef.current?.focus()
  }, [node])

  if (!node) return null

  const isTopic = node.type === 'topic'
  const isPhase = node.type === 'phase'
  const isFinal = node.type === 'final'

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/40 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer Container (Side Panel on md+, Bottom Sheet on mobile) */}
      <aside
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={
          isTopic
            ? `Topic details: ${node.data?.name}`
            : isPhase
            ? `Phase details: ${node.data?.name}`
            : 'Level up details'
        }
        className="fixed z-50 bottom-0 inset-x-0 md:inset-x-auto md:top-0 md:right-0 md:bottom-0 w-full md:w-[380px] max-h-[85vh] md:max-h-full bg-white dark:bg-[#11141c] border-t md:border-t-0 md:border-l border-black/[0.08] dark:border-white/[0.08] shadow-2xl flex flex-col focus:outline-none animate-in slide-in-from-bottom md:slide-in-from-right duration-200"
      >
        {/* Panel Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-black/[0.06] dark:border-white/[0.06]">
          <div className="flex items-center gap-2 text-xs font-medium tabular-nums text-neutral-500">
            {isTopic && (
              <>
                <span>{node.phase?.label}</span>
                <span>·</span>
                <span>Topic {node.topicIndex + 1}</span>
              </>
            )}
            {isPhase && (
              <>
                <span>Phase {String(node.phaseIndex + 1).padStart(2, '0')}</span>
                <span>·</span>
                <span className="capitalize">{node.data?.level}</span>
              </>
            )}
            {isFinal && (
              <span className="flex items-center gap-1.5 text-[#0A66C2]">
                <GraduationCap className="h-4 w-4" />
                Advanced certifications
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors"
            aria-label="Close panel"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-6">
          {/* ─────────────────── TOPIC VIEW ─────────────────── */}
          {isTopic && (
            <TopicContent
              topicNode={node}
              completed={completed}
              toggleTopic={toggleTopic}
              langFilter={langFilter}
              onLangChange={setLangFilter}
            />
          )}

          {/* ─────────────────── PHASE VIEW ─────────────────── */}
          {isPhase && (
            <PhaseContent
              phaseNode={node}
              completed={completed}
              toggleTopic={toggleTopic}
              langFilter={langFilter}
              onLangChange={setLangFilter}
            />
          )}

          {/* ─────────────────── FINAL VIEW ─────────────────── */}
          {isFinal && <FinalContent courses={node.data} />}
        </div>
      </aside>
    </>
  )
}

function TopicContent({ topicNode, completed, toggleTopic, langFilter, onLangChange }) {
  const { data: topic, phase, topicId } = topicNode
  const isDone = completed.has(topicId)
  const resources = useMemo(() => phase?.resources || [], [phase?.resources])

  // Check if any resource has `lang` defined
  const hasLangField = useMemo(() => hasLangResources(resources), [resources])

  const { resources: filteredResources, fellBackToAll } = useMemo(
    () => filterAndSortResourcesWithMeta(resources, langFilter),
    [resources, langFilter]
  )

  return (
    <>
      {/* Title & Checkbox */}
      <div className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-neutral-900 dark:text-neutral-100 leading-snug">
          {topic.name}
        </h2>

        {/* Toggle Checkbox */}
        <label className="flex items-center gap-3 p-3 rounded-lg border border-black/[0.08] dark:border-white/[0.08] bg-black/[0.02] dark:bg-[#1a1e28] cursor-pointer hover:border-[#0A66C2]/40 transition-colors select-none">
          <input
            type="checkbox"
            checked={isDone}
            onChange={() => toggleTopic(topicId)}
            className="sr-only"
            aria-label={`Mark ${topic.name} as complete`}
          />
          <div
            className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${
              isDone
                ? 'bg-[#0A66C2] border-[#0A66C2] text-white'
                : 'border-black/30 dark:border-white/30 bg-white dark:bg-[#11141c]'
            }`}
          >
            {isDone && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
          </div>
          <span
            className={`text-xs font-medium ${
              isDone ? 'text-[#0A66C2]' : 'text-neutral-700 dark:text-neutral-300'
            }`}
          >
            {isDone ? 'Milestone forged' : 'Mark as done'}
          </span>
        </label>
      </div>

      {/* Description / Details */}
      {topic.detail && (
        <div className="space-y-1.5">
          <span className="text-[11px] font-medium tabular-nums text-neutral-400 uppercase tracking-[0.04em] block">
            Scope & concept
          </span>
          <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
            {topic.detail}
          </p>
        </div>
      )}

      {/* Personal Note Editor */}
      <TopicNoteEditor topicId={topicId} compact />

      {/* Recommended Learning Resources */}
      {resources.length > 0 && (
        <div className="space-y-3 pt-2 border-t border-black/[0.06] dark:border-white/[0.06]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium tabular-nums text-neutral-400 uppercase tracking-[0.04em]">
              Phase resources ({resources.length})
            </span>

            {/* Optional Language Filter Toggle */}
            {hasLangField && (
              <LangFilterToggle value={langFilter} onChange={onLangChange} />
            )}
          </div>

          {fellBackToAll && (
            <p className="text-[11px] text-[#4a6490] px-2.5 py-1.5 rounded-lg bg-[#e3efff]/60 border border-[#cfe2fb]/80">
              No {langFilter === 'hi' ? 'Hindi' : 'English'} links in this phase yet — showing all resources.
            </p>
          )}

          <div className="space-y-2">
            {filteredResources.map((res, idx) => (
              <ResourceCard key={res.url || idx} resource={res} />
            ))}
          </div>
        </div>
      )}
    </>
  )
}

function PhaseContent({ phaseNode, completed, toggleTopic, langFilter, onLangChange }) {
  const { data: phase } = phaseNode
  const topics = phase.topics || []
  const resources = useMemo(() => phase.resources || [], [phase.resources])

  let doneCount = 0
  topics.forEach((t) => {
    const tid = getTopicId(phase.id, t.name)
    if (completed.has(tid)) doneCount += 1
  })
  const percent = topics.length > 0 ? Math.round((doneCount / topics.length) * 100) : 0

  const hasLangField = useMemo(() => hasLangResources(resources), [resources])

  const { resources: filteredResources, fellBackToAll } = useMemo(
    () => filterAndSortResourcesWithMeta(resources, langFilter),
    [resources, langFilter]
  )

  return (
    <>
      <div className="space-y-2">
        <h2 className="font-display text-lg font-semibold text-neutral-900 dark:text-neutral-100">
          {phase.name}
        </h2>
        <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
          {phase.desc}
        </p>

        {/* Phase progress stats */}
        <div className="pt-2">
          <div className="flex items-center justify-between text-xs font-medium tabular-nums text-neutral-500 mb-1">
            <span>Progress</span>
            <span>
              {doneCount}/{topics.length} topics ({percent}%)
            </span>
          </div>
          <div className="w-full bg-black/[0.06] dark:bg-white/[0.08] h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-[#0A66C2] h-full rounded-full transition-all duration-300"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Topics Checklist */}
      <div className="space-y-2.5 pt-2 border-t border-black/[0.06] dark:border-white/[0.06]">
        <span className="text-[11px] font-medium tabular-nums text-neutral-400 uppercase tracking-[0.04em] block">
          Phase milestones ({topics.length})
        </span>

        <div className="space-y-1.5">
          {topics.map((t) => {
            const topicId = getTopicId(phase.id, t.name)
            const isDone = completed.has(topicId)

            return (
              <label
                key={topicId}
                className="flex items-start gap-2.5 p-2 rounded-lg border border-black/[0.06] dark:border-white/[0.06] bg-white dark:bg-[#1a1e28] cursor-pointer hover:border-black/20 dark:hover:border-white/20 transition-colors"
              >
                <input
                  type="checkbox"
                  checked={isDone}
                  onChange={() => toggleTopic(topicId)}
                  className="sr-only"
                />
                <div
                  className={`w-4 h-4 rounded border flex items-center justify-center mt-0.5 transition-colors flex-shrink-0 ${
                    isDone
                      ? 'bg-[#0A66C2] border-[#0A66C2] text-white'
                      : 'border-black/30 dark:border-white/30 bg-white dark:bg-[#11141c]'
                  }`}
                >
                  {isDone && <Check className="h-3 w-3 stroke-[2]" />}
                </div>
                <div className="flex-1 min-w-0">
                  <span
                    className={`text-xs block ${
                      isDone
                        ? 'line-through text-neutral-400 dark:text-neutral-500'
                        : 'text-neutral-800 dark:text-neutral-200 font-medium'
                    }`}
                  >
                    {t.name}
                  </span>
                  {t.detail && (
                    <span className="text-[11px] text-neutral-500 block truncate mt-0.5">
                      {t.detail}
                    </span>
                  )}
                </div>
              </label>
            )
          })}
        </div>
      </div>

      {/* Resources */}
      {resources.length > 0 && (
        <div className="space-y-2.5 pt-2 border-t border-black/[0.06] dark:border-white/[0.06]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium tabular-nums text-neutral-400 uppercase tracking-[0.04em]">
              Phase resources ({resources.length})
            </span>

            {hasLangField && (
              <LangFilterToggle value={langFilter} onChange={onLangChange} />
            )}
          </div>

          {fellBackToAll && (
            <p className="text-[11px] text-[#4a6490] px-2.5 py-1.5 rounded-lg bg-[#e3efff]/60 border border-[#cfe2fb]/80">
              No {langFilter === 'hi' ? 'Hindi' : 'English'} links in this phase yet — showing all resources.
            </p>
          )}

          <div className="space-y-2">
            {filteredResources.map((res, idx) => (
              <ResourceCard key={res.url || idx} resource={res} />
            ))}
          </div>
        </div>
      )}

      {/* Proof-of-work project link for this phase */}
      <div className="pt-2 border-t border-black/[0.06] dark:border-white/[0.06]">
        <PhaseProjectCard phaseId={phase.id} phaseLabel={phase.label} />
      </div>
    </>
  )
}

function LangFilterToggle({ value, onChange }) {
  return (
    <div
      role="group"
      aria-label="Filter resources by language"
      className="inline-flex rounded-md border border-black/[0.08] dark:border-white/[0.08] p-0.5 text-[10px] font-medium tabular-nums tracking-[0.04em] bg-black/[0.02] dark:bg-[#1a1e28]"
    >
      {[
        { id: 'all', label: 'All' },
        { id: 'en', label: 'EN' },
        { id: 'hi', label: 'HI' },
      ].map((opt) => (
        <button
          key={opt.id}
          type="button"
          onClick={() => onChange(opt.id)}
          aria-pressed={value === opt.id}
          className={`px-1.5 py-0.5 rounded transition-colors ${
            value === opt.id
              ? 'bg-white dark:bg-[#11141c] text-[#0A66C2] font-medium shadow-xs'
              : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  )
}

function FinalContent({ courses }) {
  const courseList = Array.isArray(courses)
    ? [...courses].sort((a, b) => Number(!!b.recommended) - Number(!!a.recommended))
    : []

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-lg font-semibold text-neutral-900 dark:text-neutral-100">
          Level Up: Advanced Specialization
        </h2>
        <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 mt-1 leading-relaxed">
          Industry-recognized certifications and deep-dive specializations to advance beyond foundational mastery.
        </p>
      </div>

      <div className="space-y-3 pt-2">
        {courseList.map((c, i) => {
          const isRecommended = c.recommended === true

          return (
            <div
              key={c.url || i}
              className={`p-3.5 rounded-xl border bg-white dark:bg-[#1a1e28] space-y-2 ${
                isRecommended
                  ? 'border-[#0A66C2]/35 dark:border-[#0A66C2]/45'
                  : 'border-black/[0.08] dark:border-white/[0.08]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                    <span className="text-[10px] font-medium tabular-nums uppercase tracking-[0.04em] text-[#0A66C2]">
                      {c.platform || 'Certification'}
                    </span>
                    {isRecommended && (
                      <span
                        title={c.recommendedReason || 'Top community-reviewed pick'}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded tabular-nums tracking-[0.04em] text-[10px] font-medium bg-[#0A66C2]/10 text-[#0A66C2] border border-[#0A66C2]/25"
                      >
                        <Award className="h-3 w-3" strokeWidth={1.75} />
                        <span>Top recommendation</span>
                      </span>
                    )}
                  </div>
                  <h3 className="font-display text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                    {c.title}
                  </h3>
                  {c.instructor && (
                    <p className="text-xs text-neutral-500">Instructor: {c.instructor}</p>
                  )}
                  {c.recommendedReason && (
                    <p className="text-[11px] text-[#0A66C2]/80 dark:text-[#60a5fa]/80 mt-0.5">
                      {c.recommendedReason}
                    </p>
                  )}
                </div>
                {c.url && (
                  <a
                    href={c.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1.5 rounded-lg border border-black/[0.08] dark:border-white/[0.08] hover:border-[#0A66C2] text-[#0A66C2] transition-colors flex-shrink-0"
                    aria-label={`Open ${c.title}`}
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
              </div>

            {c.bestFor && (
              <p className="text-xs text-neutral-600 dark:text-neutral-400">
                <span className="font-medium text-neutral-700 dark:text-neutral-300">Best for: </span>
                {c.bestFor}
              </p>
            )}

            {c.whyThis && (
              <p className="text-xs text-neutral-600 dark:text-neutral-400">
                <span className="font-medium text-neutral-700 dark:text-neutral-300">Why this: </span>
                {c.whyThis}
              </p>
            )}

            {c.freeAlternative && (
              <p className="text-xs text-neutral-600 dark:text-neutral-400">
                <span className="font-medium text-neutral-700 dark:text-neutral-300">Free alternative: </span>
                {c.freeAlternative}
              </p>
            )}

            {(c.rating || c.priceChecked) && (
              <div className="pt-1 space-y-1 font-medium tabular-nums text-[11px] text-neutral-500 dark:text-neutral-400">
                {c.rating && <div>Rating: {c.rating}</div>}
                {c.priceChecked && (
                  <div>
                    Price{c.checkedOn ? ` (${c.checkedOn})` : ''}: {c.priceChecked}
                  </div>
                )}
              </div>
            )}

            {c.note && (
              <p className="text-[11px] text-amber-700 dark:text-amber-400 leading-snug">
                {c.note}
              </p>
            )}

            {c.covers && (
              <div className="flex items-center gap-1.5 flex-wrap pt-1">
                {Array.isArray(c.covers) ? (
                  c.covers.map((tag, tIdx) => (
                    <span
                      key={tIdx}
                      className="px-1.5 py-0.5 rounded-md font-medium tabular-nums tracking-[0.04em] text-[10px] bg-black/[0.04] dark:bg-white/[0.04] text-neutral-500"
                    >
                      {tag}
                    </span>
                  ))
                ) : (
                  <span className="text-[11px] text-neutral-500">{c.covers}</span>
                )}
              </div>
            )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
