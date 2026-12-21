import { ArrowDown, CheckCircle2, PlayCircle } from 'lucide-react'
import FieldIcon from './FieldIcon'
import { FIELDS } from '../data/fields'

const TRACK_COUNT = FIELDS.length
const PHASE_COUNT = FIELDS.reduce((sum, f) => sum + (f.phases?.length || 0), 0)
const RESOURCE_COUNT = FIELDS.reduce(
  (sum, f) => sum + (f.phases?.reduce((ps, p) => ps + (p.resources?.length || 0), 0) || 0),
  0
)

export default function HeroSection({ onExplore, onLearnMore }) {
  return (
    <section className="pt-8 pb-12 sm:pt-12 sm:pb-16 border-b border-[#cfe2fb]/80 mb-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">

        {/* Left Column: Heading, purpose, actions */}
        <div className="lg:col-span-7">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#e3efff] border border-[#cfe2fb] text-xs font-semibold tabular-nums tracking-[0.02em] text-[#1146b8] mb-5">
            {TRACK_COUNT} engineering career tracks
          </div>

          <h1
            className="font-display text-3xl sm:text-5xl font-bold text-[#0a2a72] tracking-tight leading-[1.06] mb-4"
            style={{ letterSpacing: '-0.03em' }}
          >
            Structured learning paths for software careers
          </h1>

          <p className="text-base text-[#35507f] leading-relaxed max-w-xl mb-7">
            Sequential phases, verified free resources, and realistic time commitments.
            Built to guide self-directed developers from fundamentals to production readiness.
          </p>

          <div className="flex items-center gap-3 flex-wrap mb-8">
            <button
              onClick={onExplore}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-full text-white shadow-[0_10px_24px_-10px_rgba(17,70,184,0.85)] hover:brightness-110 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d6fe0]"
              style={{ background: 'linear-gradient(160deg, #5aa6f7 0%, #1146b8 100%)' }}
            >
              Browse roadmaps
              <ArrowDown className="h-3.5 w-3.5" strokeWidth={2} />
            </button>

            {onLearnMore && (
              <button
                onClick={onLearnMore}
                className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold rounded-full text-[#1146b8] bg-white/80 hover:bg-white border border-[#cfe2fb] hover:border-[#5aa6f7] shadow-[0_8px_20px_-14px_rgba(17,70,184,0.4)] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d6fe0]"
              >
                Curation principles
              </button>
            )}
          </div>

          {/* Metric row */}
          <div className="flex items-center gap-6 pt-6 border-t border-[#cfe2fb]/80 text-xs font-medium tabular-nums text-[#4a6490]">
            <div>
              <span className="font-display text-lg font-bold text-[#0a2a72] tabular-nums block">
                {TRACK_COUNT}
              </span>
              Tracks
            </div>
            <div className="h-6 w-px bg-[#cfe2fb]" />
            <div>
              <span className="font-display text-lg font-bold text-[#0a2a72] tabular-nums block">
                {PHASE_COUNT}
              </span>
              Phases
            </div>
            <div className="h-6 w-px bg-[#cfe2fb]" />
            <div>
              <span className="font-display text-lg font-bold text-[#0a2a72] tabular-nums block">
                {RESOURCE_COUNT}
              </span>
              Curated links
            </div>
          </div>
        </div>

        {/* Right Column: Authentic Product Preview */}
        <div className="lg:col-span-5">
          <div className="bg-white/75 backdrop-blur-md border border-[#cfe2fb] rounded-3xl p-5 shadow-[0_18px_40px_-26px_rgba(17,70,184,0.45)]">
            {/* Preview header */}
            <div className="flex items-center justify-between pb-3.5 border-b border-[#cfe2fb]/70 mb-4">
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-2xl flex items-center justify-center text-white shadow-[0_8px_20px_-8px_rgba(17,70,184,0.8)]"
                  style={{ background: 'linear-gradient(160deg, #5aa6f7 0%, #1146b8 100%)' }}
                >
                  <FieldIcon fieldId="frontend" className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-display text-sm font-semibold text-[#0a2a72]">
                    Frontend Dev
                  </div>
                  <div className="text-[11px] font-medium tabular-nums text-[#4a6490]">
                    Phase 01 · 3–5 weeks
                  </div>
                </div>
              </div>
              <span className="px-2.5 py-0.5 text-[11px] font-semibold tabular-nums rounded-full bg-[#e3efff] text-[#1146b8]">
                Beginner
              </span>
            </div>

            {/* Preview Milestone Items */}
            <div className="space-y-2 mb-4">
              <div className="text-xs font-semibold text-[#35507f] mb-1">
                Core milestones
              </div>
              <div className="flex items-start gap-2.5 p-2.5 rounded-2xl bg-[#f5f7fa]/85 border border-[#cfe2fb]/70">
                <CheckCircle2 className="h-4 w-4 text-[#1146b8] mt-0.5 flex-shrink-0" strokeWidth={1.75} />
                <div className="text-xs">
                  <span className="font-semibold text-[#0a2a72]">HTML semantics</span>
                  <span className="text-[#4a6490] block text-[11px] mt-0.5">Tags, forms, aria labels, and SEO basics</span>
                </div>
              </div>
              <div className="flex items-start gap-2.5 p-2.5 rounded-2xl bg-[#f5f7fa]/85 border border-[#cfe2fb]/70">
                <CheckCircle2 className="h-4 w-4 text-[#1146b8] mt-0.5 flex-shrink-0" strokeWidth={1.75} />
                <div className="text-xs">
                  <span className="font-semibold text-[#0a2a72]">CSS box model & layout</span>
                  <span className="text-[#4a6490] block text-[11px] mt-0.5">Flexbox and Grid layout systems</span>
                </div>
              </div>
            </div>

            {/* Preview Verified Resource */}
            <div className="pt-3 border-t border-[#cfe2fb]/70">
              <div className="flex items-center justify-between text-[11px] text-[#4a6490]">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#35507f]">
                  <PlayCircle className="h-3.5 w-3.5 text-[#1146b8]" strokeWidth={1.75} />
                  freeCodeCamp · HTML Full Course
                </span>
                <span className="font-semibold text-[#1146b8] bg-[#e3efff] px-2 py-0.5 rounded-full tabular-nums">
                  Free
                </span>
              </div>
            </div>
          </div>
        </div>

      </div>
    </section>
  )
}
