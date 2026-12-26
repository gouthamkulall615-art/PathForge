import { useMemo, useState, lazy, Suspense } from 'react'
import { Link } from 'react-router-dom'
import {
  Flame,
  Trophy,
  CheckCircle2,
  CalendarDays,
  ArrowRight,
  LogIn,
  Compass,
  Share2,
  Clock,
  Info,
  Bookmark,
  FolderGit2,
  Globe,
  ExternalLink,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useProgress } from '../contexts/ProgressContext'
import { useProfile } from '../contexts/ProfileContext'
import { FIELDS } from '../data/fields'
import { getStreakStats } from '../lib/streakStats'
import { getShareStats } from '../lib/shareStats'
import ActivityHeatmap from '../components/ActivityHeatmap'
import FieldIcon from '../components/FieldIcon'

const ShareModal = lazy(() => import('../components/share/ShareModal'))

function getInitials(name) {
  if (!name) return 'PF'
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function formatRelativeTime(iso) {
  const ms = Date.parse(iso)
  if (!Number.isFinite(ms)) return ''
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000))
  if (diffSec < 60) return 'just now'
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr}h ago`
  const diffDays = Math.floor(diffHr / 24)
  if (diffDays === 1) return 'yesterday'
  if (diffDays < 30) return `${diffDays}d ago`
  return new Date(ms).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export default function ProfilePage() {
  const { user } = useAuth()
  const {
    completed,
    topicCompletedAt,
    topicNotes,
    bookmarkedUrls,
    phaseProjects,
    toggleBookmark,
    getFieldProgress,
  } = useProgress()
  const { hasProfile } = useProfile()
  const [failedAvatarUrl, setFailedAvatarUrl] = useState(null)
  const [shareFieldId, setShareFieldId] = useState(null)

  const stats = useMemo(
    () => getStreakStats(topicCompletedAt, completed, FIELDS, { weeks: 20, recentLimit: 8 }),
    [topicCompletedAt, completed]
  )

  const noteCount = useMemo(() => Object.keys(topicNotes || {}).length, [topicNotes])

  const projectRows = useMemo(() => {
    const phaseLookup = new Map()
    for (const field of FIELDS) {
      for (const phase of field.phases || []) {
        phaseLookup.set(phase.id, { field, phase })
      }
    }
    return Object.entries(phaseProjects || {})
      .map(([phaseId, project]) => {
        const meta = phaseLookup.get(phaseId)
        return {
          phaseId,
          fieldId: meta?.field?.id || '',
          fieldName: meta?.field?.name || '',
          phaseLabel: meta?.phase?.label || phaseId,
          phaseName: meta?.phase?.name || '',
          ...project,
        }
      })
      .sort((a, b) => Date.parse(b.updatedAt || 0) - Date.parse(a.updatedAt || 0))
  }, [phaseProjects])

  const savedResourceRows = useMemo(() => {
    const resourceLookup = new Map()
    for (const field of FIELDS) {
      for (const phase of field.phases || []) {
        for (const r of phase.resources || []) {
          if (r.url && !resourceLookup.has(r.url)) {
            resourceLookup.set(r.url, {
              url: r.url,
              label: r.label,
              lang: r.lang || null,
              type: r.type || 'docs',
              fieldId: field.id,
              fieldName: field.name,
              phaseLabel: phase.label,
            })
          }
        }
      }
    }
    return Array.from(bookmarkedUrls || []).map((url) => (
      resourceLookup.get(url) || {
        url,
        label: url,
        lang: null,
        type: 'docs',
        fieldId: '',
        fieldName: 'External link',
        phaseLabel: '',
      }
    ))
  }, [bookmarkedUrls])

  const trackRows = useMemo(() => {
    return FIELDS.map((field) => {
      const progress = getFieldProgress(field)
      return { field, ...progress }
    }).sort((a, b) => b.done - a.done || a.field.name.localeCompare(b.field.name))
  }, [getFieldProgress])

  const startedTracks = trackRows.filter((row) => row.done > 0)
  const shareField = shareFieldId ? FIELDS.find((f) => f.id === shareFieldId) || null : null
  const shareStats = shareField ? getShareStats(shareField, completed) : null

  const isAvatarValid = Boolean(user?.picture && failedAvatarUrl !== user.picture)

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header card */}
      <section className="p-6 sm:p-8 rounded-3xl border border-[#cfe2fb] bg-white/80 backdrop-blur-xl shadow-[0_18px_40px_-26px_rgba(17,70,184,0.45)] flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4 min-w-0">
          {user && isAvatarValid ? (
            <img
              src={user.picture}
              alt={user.name}
              onError={() => setFailedAvatarUrl(user.picture)}
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-2xl object-cover border border-[#cfe2fb] shrink-0"
            />
          ) : (
            <div
              className="w-16 h-16 rounded-2xl text-white flex items-center justify-center font-display text-xl font-bold shadow-[0_10px_24px_-10px_rgba(17,70,184,0.85)] shrink-0"
              style={{ background: 'linear-gradient(160deg, #5aa6f7 0%, #1146b8 100%)' }}
            >
              {user ? getInitials(user.name) : 'G'}
            </div>
          )}

          <div className="min-w-0">
            <h1
              className="font-display text-2xl sm:text-3xl font-bold text-[#0a2a72] truncate"
              style={{ letterSpacing: '-0.025em' }}
            >
              {user ? user.name : 'Guest Learner'}
            </h1>
            <p className="text-xs sm:text-sm text-[#4a6490] truncate mt-0.5">
              {user ? user.email : 'Progress and streaks are saved locally in this browser.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {hasProfile && (
            <Link
              to="/my-path"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#cfe2fb] bg-white hover:border-[#5aa6f7] text-xs font-semibold text-[#0a2a72] transition-colors"
            >
              <Compass className="h-3.5 w-3.5 text-[#1146b8]" strokeWidth={1.75} />
              My Path
            </Link>
          )}
          {user ? (
            <Link
              to="/#tracks"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold text-white shadow-[0_8px_20px_-8px_rgba(17,70,184,0.85)] hover:brightness-110 transition-all"
              style={{ background: 'linear-gradient(160deg, #5aa6f7 0%, #1146b8 100%)' }}
            >
              Explore tracks
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
            </Link>
          ) : (
            <Link
              to="/login"
              state={{ from: '/profile' }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold text-white shadow-[0_8px_20px_-8px_rgba(17,70,184,0.85)] hover:brightness-110 transition-all"
              style={{ background: 'linear-gradient(160deg, #5aa6f7 0%, #1146b8 100%)' }}
            >
              <LogIn className="h-3.5 w-3.5" strokeWidth={1.75} />
              Sign in to sync
            </Link>
          )}
        </div>
      </section>

      {/* 4 Key Stats */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-5 rounded-3xl border border-[#cfe2fb] bg-white/80 backdrop-blur-md shadow-[0_14px_32px_-24px_rgba(17,70,184,0.4)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#4a6490]">Current streak</span>
            <Flame
              className={`h-4 w-4 ${stats.currentStreak > 0 ? 'text-amber-600' : 'text-[#8aa0c4]'}`}
              strokeWidth={1.75}
            />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5 tabular-nums">
            <span className="font-display text-3xl font-bold text-[#0a2a72]">
              {stats.currentStreak}
            </span>
            <span className="text-xs font-medium text-[#4a6490]">
              {stats.currentStreak === 1 ? 'day' : 'days'}
            </span>
          </div>
        </div>

        <div className="p-5 rounded-3xl border border-[#cfe2fb] bg-white/80 backdrop-blur-md shadow-[0_14px_32px_-24px_rgba(17,70,184,0.4)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#4a6490]">Longest streak</span>
            <Trophy className="h-4 w-4 text-[#1146b8]" strokeWidth={1.75} />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5 tabular-nums">
            <span className="font-display text-3xl font-bold text-[#0a2a72]">
              {stats.longestStreak}
            </span>
            <span className="text-xs font-medium text-[#4a6490]">
              {stats.longestStreak === 1 ? 'day' : 'days'}
            </span>
          </div>
        </div>

        <div className="p-5 rounded-3xl border border-[#cfe2fb] bg-white/80 backdrop-blur-md shadow-[0_14px_32px_-24px_rgba(17,70,184,0.4)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#4a6490]">Topics forged</span>
            <CheckCircle2 className="h-4 w-4 text-[#1146b8]" strokeWidth={1.75} />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5 tabular-nums">
            <span className="font-display text-3xl font-bold text-[#0a2a72]">
              {stats.totalCompleted}
            </span>
            <span className="text-xs font-medium text-[#4a6490]">
              {stats.completedLast7Days} this week
            </span>
          </div>
        </div>

        <div className="p-5 rounded-3xl border border-[#cfe2fb] bg-white/80 backdrop-blur-md shadow-[0_14px_32px_-24px_rgba(17,70,184,0.4)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#4a6490]">Active days</span>
            <CalendarDays className="h-4 w-4 text-[#1146b8]" strokeWidth={1.75} />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5 tabular-nums">
            <span className="font-display text-3xl font-bold text-[#0a2a72]">
              {stats.totalActiveDays}
            </span>
            <span className="text-xs font-medium text-[#4a6490]">
              {noteCount > 0 ? `${noteCount} ${noteCount === 1 ? 'note' : 'notes'}` : 'recorded'}
            </span>
          </div>
        </div>
      </section>

      {/* Activity heatmap card */}
      <section className="p-6 sm:p-7 rounded-3xl border border-[#cfe2fb] bg-white/80 backdrop-blur-md shadow-[0_18px_40px_-26px_rgba(17,70,184,0.45)] space-y-4">
        <div className="flex items-baseline justify-between gap-2 flex-wrap">
          <h2 className="font-display text-lg font-semibold text-[#0a2a72]">
            Activity heatmap
          </h2>
          <span className="text-xs font-medium tabular-nums text-[#4a6490]">
            Last 20 weeks · {stats.trackedCount} timestamped {stats.trackedCount === 1 ? 'topic' : 'topics'}
          </span>
        </div>

        <ActivityHeatmap weekColumns={stats.weekColumns} />

        {stats.untrackedLegacyCount > 0 && (
          <p className="inline-flex items-start gap-1.5 text-[11px] text-[#4a6490] pt-1">
            <Info className="h-3.5 w-3.5 text-[#1146b8] shrink-0 mt-0.5" strokeWidth={1.75} />
            <span>
              {stats.untrackedLegacyCount}{' '}
              {stats.untrackedLegacyCount === 1 ? 'topic was' : 'topics were'} completed before timestamps were enabled and still count toward your totals, but are not plotted on the heatmap.
            </span>
          </p>
        )}
      </section>

      {/* Two-column lower grid: Track progress & Recent activity */}
      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        {/* Track progress */}
        <section className="p-6 rounded-3xl border border-[#cfe2fb] bg-white/80 backdrop-blur-md shadow-[0_18px_40px_-26px_rgba(17,70,184,0.45)] space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#0a2a72]">
              Track progress
            </h2>
            <span className="text-xs font-medium tabular-nums text-[#4a6490]">
              {startedTracks.length} of {FIELDS.length} started
            </span>
          </div>

          {startedTracks.length === 0 ? (
            <div className="py-8 text-center space-y-3">
              <p className="text-sm text-[#4a6490]">
                You haven&apos;t forged any topics yet. Pick a track to start your streak.
              </p>
              <Link
                to="/#tracks"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#e3efff] text-[#1146b8] text-xs font-semibold hover:bg-[#cfe2fb] transition-colors"
              >
                Browse all 10 tracks
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
              </Link>
            </div>
          ) : (
            <ul className="space-y-3">
              {startedTracks.map(({ field, done, total, percent }) => (
                <li
                  key={field.id}
                  className="p-3.5 rounded-2xl border border-[#cfe2fb]/80 bg-white/85 flex items-center gap-3"
                >
                  <span
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0 shadow-[0_6px_14px_-6px_rgba(17,70,184,0.75)]"
                    style={{ background: 'linear-gradient(160deg, #5aa6f7 0%, #1146b8 100%)' }}
                  >
                    <FieldIcon fieldId={field.id} className="h-4 w-4" />
                  </span>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        to={`/tracks/${field.id}`}
                        className="text-sm font-semibold text-[#0a2a72] hover:text-[#1146b8] truncate"
                      >
                        {field.name}
                      </Link>
                      <span className="text-xs font-semibold tabular-nums text-[#1146b8] shrink-0">
                        {percent}%
                      </span>
                    </div>
                    <div className="mt-1.5 w-full h-1.5 rounded-full bg-[#e3efff] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-[width] duration-300"
                        style={{
                          width: `${percent}%`,
                          background: 'linear-gradient(90deg, #5aa6f7 0%, #1146b8 100%)',
                        }}
                      />
                    </div>
                    <p className="text-[11px] font-medium tabular-nums text-[#4a6490] mt-1">
                      {done}/{total} topics forged
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShareFieldId(field.id)}
                    aria-label={`Share ${field.name} progress`}
                    title={`Share ${field.name} progress`}
                    className="p-2 rounded-xl border border-[#cfe2fb] bg-[#f5f7fa] hover:bg-[#e3efff] text-[#1146b8] transition-colors shrink-0"
                  >
                    <Share2 className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Recent activity */}
        <section className="p-6 rounded-3xl border border-[#cfe2fb] bg-white/80 backdrop-blur-md shadow-[0_18px_40px_-26px_rgba(17,70,184,0.45)] space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#0a2a72]">
              Recent activity
            </h2>
            <Clock className="h-4 w-4 text-[#4a6490]" strokeWidth={1.75} aria-hidden="true" />
          </div>

          {stats.recentActivity.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm text-[#4a6490]">
                Mark a topic complete inside any track to start recording your timeline.
              </p>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {stats.recentActivity.map((item) => (
                <li key={item.topicId}>
                  <Link
                    to={
                      item.fieldId
                        ? `/tracks/${item.fieldId}?q=${encodeURIComponent(item.topicName)}`
                        : '/#tracks'
                    }
                    className="group flex items-start justify-between gap-3 p-3 rounded-2xl border border-[#cfe2fb]/70 bg-white/80 hover:border-[#5aa6f7] hover:bg-white transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0a2a72] group-hover:text-[#1146b8] truncate">
                        {item.topicName}
                      </p>
                      <p className="text-[11px] text-[#4a6490] truncate mt-0.5">
                        {item.fieldName}
                        {item.phaseLabel ? ` · ${item.phaseLabel}` : ''}
                      </p>
                    </div>
                    <time
                      dateTime={item.completedAt}
                      title={new Date(item.completedAt).toLocaleString()}
                      className="text-[11px] font-medium tabular-nums text-[#6a80a8] whitespace-nowrap shrink-0 mt-0.5"
                    >
                      {formatRelativeTime(item.completedAt)}
                    </time>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Proof-of-work projects & Saved resources */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Proof-of-work projects */}
        <section className="p-6 rounded-3xl border border-[#cfe2fb] bg-white/80 backdrop-blur-md shadow-[0_18px_40px_-26px_rgba(17,70,184,0.45)] space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#0a2a72]">
              Proof-of-work projects
            </h2>
            <span className="text-xs font-medium tabular-nums text-[#4a6490]">
              {projectRows.length} shipped
            </span>
          </div>

          {projectRows.length === 0 ? (
            <p className="py-6 text-sm text-[#4a6490] text-center">
              Attach a GitHub repo or live demo inside any phase to showcase shipped work here.
            </p>
          ) : (
            <ul className="space-y-3">
              {projectRows.map((proj) => (
                <li
                  key={proj.phaseId}
                  className="p-4 rounded-2xl border border-[#cfe2fb]/80 bg-white/85 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-[#1146b8] truncate">
                        {proj.fieldName ? `${proj.fieldName} · ` : ''}
                        {proj.phaseLabel}
                      </p>
                      <p className="text-sm font-semibold text-[#0a2a72] truncate mt-0.5">
                        {proj.title || proj.phaseName || 'Phase project'}
                      </p>
                    </div>
                    {proj.fieldId && (
                      <Link
                        to={`/tracks/${proj.fieldId}`}
                        className="text-[11px] font-semibold text-[#4a6490] hover:text-[#1146b8] shrink-0"
                      >
                        Open
                      </Link>
                    )}
                  </div>
                  {proj.note && (
                    <p className="text-xs text-[#35507f] leading-relaxed">{proj.note}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    {proj.repoUrl && (
                      <a
                        href={proj.repoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#e3efff] hover:bg-[#cfe2fb] text-[11px] font-semibold text-[#1146b8] transition-colors"
                      >
                        <FolderGit2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Repo
                        <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
                      </a>
                    )}
                    {proj.liveUrl && (
                      <a
                        href={proj.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1146b8] hover:bg-[#0a2a72] text-[11px] font-semibold text-white transition-colors"
                      >
                        <Globe className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Demo
                        <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
                      </a>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Saved resources */}
        <section className="p-6 rounded-3xl border border-[#cfe2fb] bg-white/80 backdrop-blur-md shadow-[0_18px_40px_-26px_rgba(17,70,184,0.45)] space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#0a2a72]">
              Saved resources
            </h2>
            <span className="text-xs font-medium tabular-nums text-[#4a6490]">
              {savedResourceRows.length} bookmarked
            </span>
          </div>

          {savedResourceRows.length === 0 ? (
            <p className="py-6 text-sm text-[#4a6490] text-center">
              Click the bookmark icon on any resource card to keep your go-to links here.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {savedResourceRows.map((res) => (
                <li
                  key={res.url}
                  className="flex items-center gap-2 rounded-2xl border border-[#cfe2fb]/80 bg-white/85 overflow-hidden"
                >
                  <a
                    href={res.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 min-w-0 flex items-start justify-between gap-2 p-3 hover:bg-[#e3efff]/45 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-[#0a2a72] truncate">
                        {res.label}
                      </p>
                      <p className="text-[11px] text-[#4a6490] truncate mt-0.5">
                        {res.fieldName}
                        {res.phaseLabel ? ` · ${res.phaseLabel}` : ''}
                        {res.lang ? ` · ${res.lang === 'hi' ? 'Hindi' : 'English'}` : ''}
                      </p>
                    </div>
                    <ExternalLink className="h-3.5 w-3.5 text-[#1146b8] shrink-0 mt-1" strokeWidth={1.75} />
                  </a>
                  <button
                    type="button"
                    onClick={() => toggleBookmark(res.url)}
                    aria-label={`Remove bookmark for ${res.label}`}
                    title="Remove bookmark"
                    className="self-stretch px-3 flex items-center justify-center border-l border-[#cfe2fb]/60 bg-[#e3efff]/60 text-[#1146b8] hover:bg-[#cfe2fb] transition-colors"
                  >
                    <Bookmark className="h-3.5 w-3.5" strokeWidth={1.85} fill="currentColor" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {shareField && shareStats && (
        <Suspense fallback={null}>
          <ShareModal
            isOpen={Boolean(shareField)}
            onClose={() => setShareFieldId(null)}
            field={shareField}
            stats={shareStats}
          />
        </Suspense>
      )}
    </div>
  )
}
