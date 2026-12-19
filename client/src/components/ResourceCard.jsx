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
} from 'lucide-react'
import { HighlightText } from '../lib/highlight'

const RESOURCE_ICON = {
  yt: PlayCircle,
  docs: BookOpen,
  overview: Zap,
}

const SENTIMENT_DOT = {
  positive: 'bg-emerald-500',
  mixed: 'bg-amber-500',
  negative: 'bg-red-500',
}

/**
 * Renders a single curated resource card with optional "Top recommendation" badge,
 * publishedYear, "older" badge, version/scope note, and expandable community review chip.
 */
export default function ResourceCard({ resource, searchQuery = '' }) {
  const [reviewOpen, setReviewOpen] = useState(false)

  if (!resource) return null

  const Icon = RESOURCE_ICON[resource.type] || ExternalLink
  const isVideo = resource.type === 'yt'
  const isOverview = resource.type === 'overview'
  const isRecommended = resource.recommended === true
  const hasYear = typeof resource.publishedYear === 'number'
  const currentYear = new Date().getFullYear()
  const isOlder = hasYear && currentYear - resource.publishedYear > 3
  const review = resource.review || null

  const dotClass = review ? SENTIMENT_DOT[review.sentiment] || SENTIMENT_DOT.mixed : ''
  const showRecommendedReason = !review && Boolean(resource.recommendedReason)
  const hasMetaRow = isRecommended || hasYear || isOverview || Boolean(resource.lang)

  return (
    <div
      className={`rounded-lg border bg-black/[0.02] dark:bg-[#1a1e28] overflow-hidden transition-colors ${
        isRecommended
          ? 'border-[#0A66C2]/35 dark:border-[#0A66C2]/45'
          : 'border-black/[0.08] dark:border-white/[0.08]'
      }`}
    >
      {/* Main resource link */}
      <a
        href={resource.url}
        target="_blank"
        rel="noopener noreferrer"
        className="group flex items-start justify-between gap-2.5 p-2.5 hover:bg-black/[0.03] dark:hover:bg-[#202532] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A66C2] focus-visible:ring-inset"
      >
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          <Icon
            className={`h-4 w-4 flex-shrink-0 mt-0.5 ${
              isOverview
                ? 'text-amber-500'
                : isVideo
                ? 'text-[#0A66C2]'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}
            strokeWidth={1.5}
          />
          <div className="min-w-0 flex-1">
            <span className="text-xs font-medium text-[#111827] dark:text-[#eef0f5] group-hover:text-[#0A66C2] transition-colors block">
              <HighlightText text={resource.label} query={searchQuery} />
            </span>

            {/* Subtle badge / year / type / language / note metadata */}
            {(hasMetaRow || showRecommendedReason || resource.note) && (
              <div className="mt-1 space-y-1">
                {hasMetaRow && (
                  <div className="flex items-center gap-1.5 flex-wrap font-mono text-[10px] text-[#6b7487] dark:text-[#7a8296]">
                    {isRecommended && (
                      <span
                        title={resource.recommendedReason || 'Top community-reviewed pick'}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-mono text-[10px] font-medium bg-[#0A66C2]/10 text-[#0A66C2] border border-[#0A66C2]/25"
                      >
                        <Award className="h-3 w-3" strokeWidth={1.75} />
                        <span>Top recommendation</span>
                      </span>
                    )}
                    {hasYear && <span>{resource.publishedYear}</span>}
                    {isOlder && (
                      <span className="px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20">
                        older
                      </span>
                    )}
                    {isOverview && (
                      <span className="px-1.5 py-0.2 rounded bg-black/[0.04] dark:bg-white/[0.06] text-[#4b5565] dark:text-[#a3a9b8] border border-black/[0.06] dark:border-white/[0.08]">
                        overview
                      </span>
                    )}
                    {resource.lang && (
                      <span className="uppercase">
                        {resource.lang === 'hi' ? 'Hindi' : 'English'}
                      </span>
                    )}
                  </div>
                )}

                {showRecommendedReason && (
                  <p className="text-[11px] text-[#0A66C2]/80 dark:text-[#60a5fa]/80 truncate">
                    {resource.recommendedReason}
                  </p>
                )}

                {resource.note && (
                  <p className="text-[11px] text-[#6b7487] dark:text-[#7a8296] leading-snug">
                    {resource.note}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        <ExternalLink
          className="h-3.5 w-3.5 text-[#6b7487] dark:text-[#7a8296] group-hover:text-[#0A66C2] flex-shrink-0 mt-0.5 transition-colors"
          strokeWidth={1.5}
        />
      </a>

      {/* Expandable community review chip (only rendered when review is non-null) */}
      {review && (
        <div className="border-t border-black/[0.05] dark:border-white/[0.05]">
          <button
            type="button"
            onClick={() => setReviewOpen((prev) => !prev)}
            aria-expanded={reviewOpen}
            aria-label={`Community review (${review.sentiment}): ${review.summary}`}
            className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-left hover:bg-black/[0.03] dark:hover:bg-white/[0.03] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A66C2] focus-visible:ring-inset"
          >
            <span className="flex items-center gap-2 min-w-0">
              <span
                className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${dotClass}`}
                aria-hidden="true"
              />
              <span className="text-[11px] text-[#4b5565] dark:text-[#a3a9b8] truncate">
                {review.summary}
              </span>
            </span>
            <ChevronDown
              className={`h-3 w-3 text-[#6b7487] dark:text-[#7a8296] flex-shrink-0 transition-transform duration-150 ${
                reviewOpen ? 'rotate-180' : ''
              }`}
              strokeWidth={1.5}
            />
          </button>

          {reviewOpen && (
            <div className="px-2.5 pb-2.5 pt-1 space-y-2 border-t border-black/[0.04] dark:border-white/[0.04] bg-white/50 dark:bg-[#11141c]/60">
              <p className="text-[11px] text-[#4b5565] dark:text-[#a3a9b8] leading-relaxed">
                {review.summary}
              </p>

              {Array.isArray(review.pros) && review.pros.length > 0 && (
                <ul className="space-y-1">
                  {review.pros.slice(0, 2).map((pro, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-1.5 text-[11px] text-emerald-700 dark:text-emerald-400"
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
                      className="flex items-start gap-1.5 text-[11px] text-amber-700 dark:text-amber-400"
                    >
                      <Minus className="h-3 w-3 flex-shrink-0 mt-0.5" strokeWidth={2} />
                      <span>{con}</span>
                    </li>
                  ))}
                </ul>
              )}

              {(review.sources?.length > 0 || review.checkedOn) && (
                <div className="flex items-center justify-between gap-2 flex-wrap pt-1 font-mono text-[10px] text-[#6b7487] dark:text-[#7a8296]">
                  {review.sources?.length > 0 && (
                    <div className="flex items-center gap-2 flex-wrap">
                      {review.sources.map((src, idx) => (
                        <a
                          key={idx}
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#0A66C2] hover:underline uppercase focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A66C2] rounded"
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
