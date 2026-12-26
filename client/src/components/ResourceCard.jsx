import { useState } from 'react'
import {
  PlayCircle,
  BookOpen,
  Zap,
  ExternalLink,
  ChevronDown,
  Plus,
  Minus,
  Award,
  MessageSquare,
  Bookmark,
} from 'lucide-react'
import { HighlightText } from '../lib/highlight'
import { useProgress } from '../contexts/ProgressContext'

const RESOURCE_ICON = {
  yt: PlayCircle,
  docs: BookOpen,
  overview: Zap,
}

const SENTIMENT_STYLE = {
  positive: {
    label: 'Positive',
    badge: 'text-[#1146b8]',
  },
  mixed: {
    label: 'Mixed',
    badge: 'text-amber-700',
  },
  negative: {
    label: 'Negative',
    badge: 'text-red-600',
  },
}

/**
 * Renders a single curated resource card with optional "Top recommendation" badge,
 * publishedYear, version/scope note, and expandable community review chip.
 */
export default function ResourceCard({ resource, searchQuery = '' }) {
  const [reviewOpen, setReviewOpen] = useState(false)
  const { bookmarkedUrls, toggleBookmark } = useProgress()

  if (!resource) return null

  const isBookmarked = Boolean(resource.url && bookmarkedUrls?.has(resource.url))

  const Icon = RESOURCE_ICON[resource.type] || ExternalLink
  const isVideo = resource.type === 'yt'
  const isOverview = resource.type === 'overview'
  const isRecommended = resource.recommended === true
  const hasYear = typeof resource.publishedYear === 'number'
  const review = resource.review || null

  const sentiment = review ? SENTIMENT_STYLE[review.sentiment] || SENTIMENT_STYLE.mixed : null
  const showRecommendedReason = !review && Boolean(resource.recommendedReason)
  const hasMetaRow = isRecommended || hasYear || isOverview || Boolean(resource.lang)

  return (
    <div
      className={`rounded-2xl border bg-white/80 overflow-hidden transition-colors ${
        isRecommended
          ? 'border-[#5aa6f7]/70 shadow-[0_8px_22px_-16px_rgba(17,70,184,0.45)]'
          : 'border-[#cfe2fb]/80'
      }`}
    >
      {/* Main resource link + bookmark action */}
      <div className="flex items-start">
        <a
          href={resource.url}
          target="_blank"
          rel="noopener noreferrer"
          className="group flex-1 min-w-0 flex items-start justify-between gap-2 p-3 hover:bg-[#e3efff]/45 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1d6fe0] focus-visible:ring-inset"
        >
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            <span
              className="w-7 h-7 rounded-xl flex items-center justify-center text-white flex-shrink-0 mt-0.5 shadow-[0_6px_14px_-6px_rgba(17,70,184,0.75)]"
              style={{
                background: isOverview
                  ? 'linear-gradient(160deg, #ffab6b 0%, #c2510c 100%)'
                  : isVideo
                  ? 'linear-gradient(160deg, #5aa6f7 0%, #1146b8 100%)'
                  : 'linear-gradient(160deg, #3b8ff2 0%, #0a2a72 100%)',
              }}
            >
              <Icon className="h-3.5 w-3.5" strokeWidth={1.8} />
            </span>
            <div className="min-w-0 flex-1">
              <span className="text-xs sm:text-[13px] font-semibold text-[#0a2a72] group-hover:text-[#1146b8] transition-colors block">
                <HighlightText text={resource.label} query={searchQuery} />
              </span>

              {/* Subtle badge / year / type / language / note metadata */}
              {(hasMetaRow || showRecommendedReason || resource.note) && (
                <div className="mt-1 space-y-1">
                  {hasMetaRow && (
                    <div className="flex items-center gap-1.5 flex-wrap font-medium tabular-nums text-[10px] text-[#4a6490]">
                      {isRecommended && (
                        <span
                          title={resource.recommendedReason || 'Top community-reviewed pick'}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full tabular-nums text-[10px] font-semibold bg-[#e3efff] text-[#1146b8]"
                        >
                          <Award className="h-3 w-3" strokeWidth={1.75} />
                          <span>Top recommendation</span>
                        </span>
                      )}
                      {hasYear && <span>{resource.publishedYear}</span>}
                      {isOverview && (
                        <span className="px-2 py-0.5 rounded-full bg-[#e3efff]/70 text-[#35507f] font-medium">
                          overview
                        </span>
                      )}
                      {resource.lang && (
                        <span className="uppercase font-semibold text-[#35507f]">
                          {resource.lang === 'hi' ? 'Hindi' : 'English'}
                        </span>
                      )}
                    </div>
                  )}

                  {showRecommendedReason && (
                    <p className="text-[11px] font-medium text-[#1146b8] truncate">
                      {resource.recommendedReason}
                    </p>
                  )}

                  {resource.note && (
                    <p className="text-[11px] text-[#4a6490] leading-snug">
                      {resource.note}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          <ExternalLink
            className="h-3.5 w-3.5 text-[#4a6490] group-hover:text-[#1146b8] flex-shrink-0 mt-1 transition-colors"
            strokeWidth={1.75}
          />
        </a>

        <button
          type="button"
          onClick={() => toggleBookmark(resource.url)}
          aria-pressed={isBookmarked}
          aria-label={isBookmarked ? `Remove bookmark for ${resource.label}` : `Bookmark ${resource.label}`}
          title={isBookmarked ? 'Saved — click to remove bookmark' : 'Save resource to profile'}
          className={`self-stretch px-2.5 flex items-center justify-center border-l border-[#cfe2fb]/60 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1d6fe0] focus-visible:ring-inset ${
            isBookmarked
              ? 'bg-[#e3efff]/80 text-[#1146b8]'
              : 'text-[#6a80a8] hover:text-[#1146b8] hover:bg-[#e3efff]/35'
          }`}
        >
          <Bookmark
            className="h-3.5 w-3.5"
            strokeWidth={1.85}
            fill={isBookmarked ? 'currentColor' : 'none'}
          />
        </button>
      </div>

      {/* Expandable community review chip (only rendered when review is non-null) */}
      {review && (
        <div className="border-t border-[#cfe2fb]/60">
          <button
            type="button"
            onClick={() => setReviewOpen((prev) => !prev)}
            aria-expanded={reviewOpen}
            aria-label={`Community review (${review.sentiment}): ${review.summary}`}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left hover:bg-[#e3efff]/40 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1d6fe0] focus-visible:ring-inset"
          >
            <span className="flex items-center gap-2 min-w-0">
              <MessageSquare
                className={`h-3.5 w-3.5 flex-shrink-0 ${sentiment.badge}`}
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span className="text-[11px] text-[#35507f] truncate">
                {review.summary}
              </span>
            </span>
            <ChevronDown
              className={`h-3.5 w-3.5 text-[#4a6490] flex-shrink-0 transition-transform duration-150 ${
                reviewOpen ? 'rotate-180 text-[#1146b8]' : ''
              }`}
              strokeWidth={1.75}
            />
          </button>

          {reviewOpen && (
            <div className="px-3 pb-3 pt-1.5 space-y-2 border-t border-[#cfe2fb]/50 bg-[#f5f7fa]/80">
              <p className="text-[11px] text-[#35507f] leading-relaxed">
                {review.summary}
              </p>

              {Array.isArray(review.pros) && review.pros.length > 0 && (
                <ul className="space-y-1">
                  {review.pros.slice(0, 2).map((pro, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-1.5 text-[11px] text-[#1146b8]"
                    >
                      <Plus className="h-3 w-3 flex-shrink-0 mt-0.5" strokeWidth={2} />
                      <span>{pro}</span>
                    </li>
                  ))}
                </ul>
              )}

              {Array.isArray(review.cons) && review.cons.length > 0 && (
                <ul className="space-y-1">
                  {review.cons.slice(0, 2).map((con, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-1.5 text-[11px] text-amber-800"
                    >
                      <Minus className="h-3 w-3 flex-shrink-0 mt-0.5" strokeWidth={2} />
                      <span>{con}</span>
                    </li>
                  ))}
                </ul>
              )}

              {(review.sources?.length > 0 || review.checkedOn) && (
                <div className="flex items-center justify-between gap-2 flex-wrap pt-1 font-medium tabular-nums text-[10px] text-[#4a6490]">
                  {review.sources?.length > 0 && (
                    <div className="flex items-center gap-2 flex-wrap">
                      {review.sources.map((src, idx) => (
                        <a
                          key={idx}
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#1146b8] hover:underline uppercase focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1d6fe0] rounded"
                        >
                          <span>{src.platform}</span>
                          <ExternalLink className="h-2.5 w-2.5" strokeWidth={1.5} />
                        </a>
                      ))}
                    </div>
                  )}
                  {review.checkedOn && <span>Checked {review.checkedOn}</span>}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
