import { useMemo, useState } from 'react'
import {
  Compass,
  CalendarCheck,
  FolderGit2,
  Lightbulb,
  RefreshCw,
  AlertCircle,
  Loader2,
  Bot,
} from 'lucide-react'
import { apiFetch } from '../lib/apiClient'

const CACHE_PREFIX = 'pathforge:aibrief:v1'

function buildSummaryPayload(roadmap) {
  const activePhase =
    roadmap.phases?.find((p) => p.phaseId === roadmap.startHerePhaseId) ||
    roadmap.phases?.find((p) => p.status !== 'mastered') ||
    roadmap.phases?.[0]

  return {
    trackId: roadmap.primaryFieldId,
    trackName: roadmap.primaryFieldName,
    secondaryTrackName: roadmap.secondaryFieldName || null,
    level: roadmap.profileSummary?.level || 'beginner',
    motivation: roadmap.profileSummary?.motivation || 'first-job',
    hoursPerWeek: roadmap.profileSummary?.hoursPerWeek || 8,
    targetTimeframe: roadmap.profileSummary?.targetTimeframe || '6m',
    totalWeeks: roadmap.totalCalendarWeeks || 0,
    totalHours: roadmap.totalEstimatedHours || 0,
    fitsTimeframe: Boolean(roadmap.fitsTimeframe),
    phases: (roadmap.phases || []).slice(0, 10).map((p) => ({
      name: p.name,
      status: p.status,
      hours: p.estimatedHours || 0,
    })),
    firstPhaseTopics: (activePhase?.topics || []).slice(0, 6).map((t) => t.name),
  }
}

function getCacheKey(userId) {
  return `${CACHE_PREFIX}:${userId || 'guest'}`
}

function readCachedBrief(userId, signature) {
  try {
    const raw = window.localStorage?.getItem(getCacheKey(userId))
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (parsed?.signature === signature && parsed?.brief?.headline) {
      return parsed.brief
    }
    return null
  } catch {
    return null
  }
}

function writeCachedBrief(userId, signature, brief) {
  try {
    window.localStorage?.setItem(
      getCacheKey(userId),
      JSON.stringify({ signature, brief })
    )
  } catch {
    // Ignore storage errors
  }
}

const DIFFICULTY_STYLES = {
  Beginner: 'bg-[#e3efff] text-[#1146b8]',
  Intermediate: 'bg-[#d8e8ff] text-[#0a2a72]',
  Stretch: 'bg-[#1146b8] text-white',
}

export default function AiStudyBriefCard({ roadmap, userId = 'guest', serverBrief = null }) {
  const summaryPayload = useMemo(() => buildSummaryPayload(roadmap), [roadmap])
  const signature = useMemo(() => JSON.stringify(summaryPayload), [summaryPayload])

  const [generatedState, setGeneratedState] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const cachedLocal = useMemo(() => readCachedBrief(userId, signature), [userId, signature])
  const brief =
    (generatedState?.signature === signature ? generatedState.brief : null) ||
    cachedLocal ||
    (serverBrief?.headline ? serverBrief : null)

  const handleGenerate = async (forceRefresh = false) => {
    setLoading(true)
    setError(null)
    try {
      const res = await apiFetch('/api/ai/study-brief', {
        method: 'POST',
        body: JSON.stringify({ ...summaryPayload, forceRefresh }),
      })
      if (res?.brief?.headline) {
        setGeneratedState({ signature, brief: res.brief })
        writeCachedBrief(userId, signature, res.brief)
      } else {
        setError('Could not generate your study brief right now.')
      }
    } catch (err) {
      const msg =
        err?.code === 'AI_NOT_CONFIGURED'
          ? 'AI coach is not enabled on the server yet. Your roadmap below is ready to use.'
          : err?.code === 'AI_RATE_LIMITED'
            ? err.message
            : err?.message || 'AI coach is temporarily unavailable. Your roadmap below is ready to use.'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section
      aria-label="AI Study Brief and portfolio project ideas"
      className="rounded-3xl border border-[#cfe2fb] bg-white/80 backdrop-blur-md p-5 sm:p-7 shadow-[0_18px_40px_-26px_rgba(17,70,184,0.45)] text-[#0a2a72]"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div
            className="w-10 h-10 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-[0_8px_18px_-8px_rgba(17,70,184,0.8)]"
            style={{ background: 'linear-gradient(160deg, #5aa6f7 0%, #1146b8 100%)' }}
          >
            <Bot className="h-5 w-5" strokeWidth={1.85} aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-display text-base sm:text-lg font-bold text-[#0a2a72]">
                AI Study Brief &amp; Project Ideas
              </h2>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#e3efff] text-[#1146b8] text-[10px] font-semibold uppercase tracking-[0.04em]">
                Optional · Gemini
              </span>
            </div>
            <p className="text-xs text-[#4a6490] mt-0.5">
              Generates a Week 1 plan and 2 tailored portfolio ideas from your track, level, and weekly hours. No personal details are sent.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {brief && (
            <button
              type="button"
              onClick={() => handleGenerate(true)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#cfe2fb] bg-white hover:bg-[#f0f6ff] hover:border-[#5aa6f7] text-xs font-semibold text-[#1146b8] transition-colors disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} strokeWidth={2} />
              Regenerate
            </button>
          )}
          {!brief && (
            <button
              type="button"
              onClick={() => handleGenerate(false)}
              disabled={loading}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgba(17,70,184,0.9)] transition hover:brightness-110 disabled:opacity-65"
              style={{ background: 'linear-gradient(160deg, #3b8ff2 0%, #1146b8 100%)' }}
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} />
                  Generating...
                </>
              ) : (
                <>
                  <Compass className="h-4 w-4" strokeWidth={2} />
                  Generate study brief
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Error Notice */}
      {error && (
        <div
          role="alert"
          className="mt-4 rounded-2xl border border-amber-500/25 bg-amber-500/[0.08] px-4 py-3 text-xs text-amber-900 flex items-start gap-2.5"
        >
          <AlertCircle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" strokeWidth={1.85} />
          <span>{error}</span>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && !brief && (
        <div className="mt-5 grid gap-4 md:grid-cols-2 animate-pulse" aria-live="polite">
          <div className="h-28 rounded-2xl bg-[#e3efff]/70" />
          <div className="h-28 rounded-2xl bg-[#e3efff]/70" />
        </div>
      )}

      {/* Generated Brief Content */}
      {brief && (
        <div className="mt-5 pt-5 border-t border-[#cfe2fb]/75 space-y-5">
          <div className="space-y-1.5">
            <p className="font-display text-sm sm:text-base font-bold text-[#0a2a72]">
              {brief.headline}
            </p>
            <p className="text-xs sm:text-sm text-[#35507f] leading-relaxed">
              {brief.fitSummary}
            </p>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {/* Week 1 Plan */}
            <div className="rounded-2xl border border-[#cfe2fb]/80 bg-[#f6faff] p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#1146b8] uppercase tracking-[0.04em]">
                <CalendarCheck className="h-4 w-4" strokeWidth={1.85} aria-hidden="true" />
                <span>Week 1 action plan</span>
              </div>
              <ul className="space-y-2">
                {(brief.weekOnePlan || []).map((step, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-xs sm:text-sm text-[#0a2a72] leading-relaxed">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#e3efff] text-[10px] font-bold text-[#1146b8] tabular-nums">
                      {i + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Portfolio Project Ideas */}
            <div className="rounded-2xl border border-[#cfe2fb]/80 bg-[#f6faff] p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#1146b8] uppercase tracking-[0.04em]">
                <FolderGit2 className="h-4 w-4" strokeWidth={1.85} aria-hidden="true" />
                <span>Portfolio project ideas</span>
              </div>
              <div className="space-y-2.5">
                {(brief.projectIdeas || []).map((proj, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-[#cfe2fb]/80 bg-white p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <h3 className="text-xs sm:text-sm font-semibold text-[#0a2a72]">
                        {proj.title}
                      </h3>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold tabular-nums ${
                          DIFFICULTY_STYLES[proj.difficulty] || DIFFICULTY_STYLES.Beginner
                        }`}
                      >
                        {proj.difficulty}
                      </span>
                    </div>
                    <p className="text-xs text-[#4a6490] leading-relaxed">
                      {proj.summary}
                    </p>
                    <p className="text-[11px] font-medium text-[#1146b8]">
                      Deliverable: {proj.deliverable}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {brief.pacingTip && (
            <div className="flex items-start gap-2.5 rounded-2xl bg-[#e3efff]/65 border border-[#cfe2fb]/80 px-4 py-3 text-xs text-[#0a2a72]">
              <Lightbulb className="h-4 w-4 text-[#1146b8] shrink-0 mt-0.5" strokeWidth={1.85} aria-hidden="true" />
              <span>
                <strong>Pacing tip:</strong> {brief.pacingTip}
              </span>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
