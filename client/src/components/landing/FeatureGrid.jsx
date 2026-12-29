import SpotlightCard from '../reactbits/SpotlightCard'
import {
  Map,
  Focus,
  Keyboard,
  Globe,
  Share2,
  BookOpen,
} from 'lucide-react'

const ICON_BADGE_STYLE = {
  background: 'linear-gradient(160deg, #5aa6f7 0%, #1146b8 100%)',
}

const CARD_CLASS =
  'h-full p-6 rounded-3xl border border-[#cfe2fb] dark:border-white/10 bg-white/70 dark:bg-white/[0.04] backdrop-blur-md shadow-[0_18px_40px_-26px_rgba(17,70,184,0.45)] hover:border-[#5aa6f7] hover:bg-white transition-colors flex flex-col justify-between gap-4'

export default function FeatureGrid() {
  return (
    <section
      id="features"
      aria-labelledby="features-heading"
      className="relative isolate overflow-hidden py-24 px-4 sm:px-6"
    >
      {/* Sky wash & radial blue glow matching TracksGrid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-[#e3efff] via-[#f5f7fa] to-[#f5f7fa] dark:from-[#0f1b36] dark:via-[#0b0d14] dark:to-[#0b0d14]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 -z-10 h-[50vmin] w-[110vmin] -translate-x-1/2 rounded-full"
        style={{
          background:
            'radial-gradient(closest-side, rgba(90,166,247,0.28), rgba(90,166,247,0) 70%)',
        }}
      />

      <div className="max-w-6xl mx-auto">
        <div className="mb-12 text-center">
          <p className="tabular-nums text-xs text-[#1146b8] dark:text-[#9cc9ff] uppercase tracking-[0.04em] mb-2 font-semibold">
            System Capabilities
          </p>
          <h2
            id="features-heading"
            className="font-display text-2xl sm:text-4xl font-bold text-[#0a2a72] dark:text-white tracking-tight"
          >
            Built for focused, technical learning
          </h2>
        </div>

        {/* Bento Grid Layout with Uneven Spans */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 auto-rows-fr">
          {/* Card 1: Interactive Canvas Engine with Minimap (wide span) */}
          <div className="sm:col-span-2 lg:col-span-2">
            <SpotlightCard className={CARD_CLASS}>
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div
                    className="w-10 h-10 rounded-2xl flex items-center justify-center text-white shadow-[0_8px_20px_-8px_rgba(17,70,184,0.8)]"
                    style={ICON_BADGE_STYLE}
                  >
                    <Map className="w-5 h-5" strokeWidth={1.75} />
                  </div>
                  <span className="font-medium tabular-nums text-[10px] text-[#35507f] dark:text-white/60 uppercase tracking-[0.04em]">
                    CANVAS ENGINE · PAN &amp; ZOOM
                  </span>
                </div>
                <h3 className="font-display text-base font-semibold text-[#0a2a72] dark:text-white mb-1">
                  Bounded canvas with real-time minimap
                </h3>
                <p className="text-xs text-[#4a6490] dark:text-white/65 leading-relaxed max-w-lg">
                  Navigate large curricula with mouse drag, trackpad pan, or pinch zoom from 0.4x to 1.6x.
                  The corner minimap keeps your place at every zoom level.
                </p>
              </div>

              {/* Minimap UI Fragment */}
              <div className="p-3 rounded-2xl border border-[#cfe2fb]/80 dark:border-white/10 bg-[#e3efff]/60 dark:bg-white/[0.04] flex items-center justify-between font-medium tabular-nums tracking-[0.04em] text-[11px]">
                <span className="text-[#0a2a72] dark:text-white">Viewport: X=240, Y=120</span>
                <span className="text-[#1146b8] dark:text-[#9cc9ff]">Scale: 1.00x</span>
              </div>
            </SpotlightCard>
          </div>

          {/* Card 2: Keyboard-first Navigation */}
          <div>
            <SpotlightCard className={CARD_CLASS}>
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div
                    className="w-10 h-10 rounded-2xl flex items-center justify-center text-white shadow-[0_8px_20px_-8px_rgba(17,70,184,0.8)]"
                    style={ICON_BADGE_STYLE}
                  >
                    <Keyboard className="w-5 h-5" strokeWidth={1.75} />
                  </div>
                  <span className="font-medium tabular-nums text-[10px] text-[#35507f] dark:text-white/60 uppercase tracking-[0.04em]">
                    INPUT
                  </span>
                </div>
                <h3 className="font-display text-base font-semibold text-[#0a2a72] dark:text-white mb-1">
                  Full keyboard control
                </h3>
                <p className="text-xs text-[#4a6490] dark:text-white/65 leading-relaxed">
                  Operate the map without touching the mouse.
                </p>
              </div>

              {/* Keyboard Legend UI Snippet */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#cfe2fb]/70 dark:border-white/10">
                <div className="flex items-center justify-between text-[10px] font-medium tabular-nums">
                  <span className="px-1.5 py-0.5 rounded-md bg-[#e3efff] dark:bg-white/10 text-[#1146b8] dark:text-[#9cc9ff] font-semibold">X</span>
                  <span className="text-[#4a6490] dark:text-white/65">Toggle Done</span>
                </div>
                <div className="flex items-center justify-between text-[10px] font-medium tabular-nums">
                  <span className="px-1.5 py-0.5 rounded-md bg-[#e3efff] dark:bg-white/10 text-[#1146b8] dark:text-[#9cc9ff] font-semibold">F</span>
                  <span className="text-[#4a6490] dark:text-white/65">Focus Mode</span>
                </div>
                <div className="flex items-center justify-between text-[10px] font-medium tabular-nums">
                  <span className="px-1.5 py-0.5 rounded-md bg-[#e3efff] dark:bg-white/10 text-[#1146b8] dark:text-[#9cc9ff] font-semibold">+ / -</span>
                  <span className="text-[#4a6490] dark:text-white/65">Zoom Level</span>
                </div>
                <div className="flex items-center justify-between text-[10px] font-medium tabular-nums">
                  <span className="px-1.5 py-0.5 rounded-md bg-[#e3efff] dark:bg-white/10 text-[#1146b8] dark:text-[#9cc9ff] font-semibold">Arrows</span>
                  <span className="text-[#4a6490] dark:text-white/65">Navigate Nodes</span>
                </div>
              </div>
            </SpotlightCard>
          </div>

          {/* Card 3: Focus Mode */}
          <div>
            <SpotlightCard className={CARD_CLASS}>
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div
                    className="w-10 h-10 rounded-2xl flex items-center justify-center text-white shadow-[0_8px_20px_-8px_rgba(17,70,184,0.8)]"
                    style={ICON_BADGE_STYLE}
                  >
                    <Focus className="w-5 h-5" strokeWidth={1.75} />
                  </div>
                  <span className="font-medium tabular-nums text-[10px] text-[#35507f] dark:text-white/60 uppercase tracking-[0.04em]">
                    DISTRACTION-FREE
                  </span>
                </div>
                <h3 className="font-display text-base font-semibold text-[#0a2a72] dark:text-white mb-1">
                  Phase focus mode
                </h3>
                <p className="text-xs text-[#4a6490] dark:text-white/65 leading-relaxed">
                  Dim all surrounding tracks and branches to concentrate exclusively on the current active phase.
                </p>
              </div>

              <div className="p-2.5 rounded-2xl border border-[#cfe2fb]/80 dark:border-white/10 bg-[#e3efff]/60 dark:bg-white/[0.04] font-medium tabular-nums tracking-[0.04em] text-[10px] text-[#1146b8] dark:text-[#9cc9ff] flex items-center gap-2">
                <span>Focus: Phase 02 (Async JavaScript)</span>
              </div>
            </SpotlightCard>
          </div>

          {/* Card 4: Guest Merge & Cloud Sync */}
          <div>
            <SpotlightCard className={CARD_CLASS}>
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div
                    className="w-10 h-10 rounded-2xl flex items-center justify-center text-white shadow-[0_8px_20px_-8px_rgba(17,70,184,0.8)]"
                    style={ICON_BADGE_STYLE}
                  >
                    <Share2 className="w-5 h-5" strokeWidth={1.75} />
                  </div>
                  <span className="font-medium tabular-nums text-[10px] text-[#35507f] dark:text-white/60 uppercase tracking-[0.04em]">
                    PERSISTENCE
                  </span>
                </div>
                <h3 className="font-display text-base font-semibold text-[#0a2a72] dark:text-white mb-1">
                  Guest merge on sign-in
                </h3>
                <p className="text-xs text-[#4a6490] dark:text-white/65 leading-relaxed">
                  Start anonymously with zero friction. Connect Google OAuth whenever you want to sync across devices.
                </p>
              </div>

              <div className="p-2.5 rounded-2xl border border-[#cfe2fb]/80 dark:border-white/10 bg-[#e3efff]/60 dark:bg-white/[0.04] font-medium tabular-nums tracking-[0.04em] text-[10px] text-[#4a6490] dark:text-white/65 flex items-center justify-between">
                <span>Guest LocalStorage</span>
                <span className="text-[#1146b8] dark:text-[#9cc9ff]">→ Merged to Account</span>
              </div>
            </SpotlightCard>
          </div>

          {/* Card 5: English & Hindi Language Filter */}
          <div>
            <SpotlightCard className={CARD_CLASS}>
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div
                    className="w-10 h-10 rounded-2xl flex items-center justify-center text-white shadow-[0_8px_20px_-8px_rgba(17,70,184,0.8)]"
                    style={ICON_BADGE_STYLE}
                  >
                    <Globe className="w-5 h-5" strokeWidth={1.75} />
                  </div>
                  <span className="font-medium tabular-nums text-[10px] text-[#35507f] dark:text-white/60 uppercase tracking-[0.04em]">
                    LOCALIZATION
                  </span>
                </div>
                <h3 className="font-display text-base font-semibold text-[#0a2a72] dark:text-white mb-1">
                  EN / HI resource filter
                </h3>
                <p className="text-xs text-[#4a6490] dark:text-white/65 leading-relaxed">
                  Switch or combine official English specifications with trusted Hindi video tutorials from top educators.
                </p>
              </div>

              <div className="flex items-center gap-2 font-medium tabular-nums text-[10px]">
                <span className="px-2.5 py-1 rounded-full bg-[#1146b8] text-white">English (Docs)</span>
                <span className="px-2.5 py-1 rounded-full bg-[#e3efff] dark:bg-white/10 text-[#1146b8] dark:text-[#9cc9ff]">हिन्दी (Videos)</span>
              </div>
            </SpotlightCard>
          </div>

          {/* Card 6: Free Core Integrity (wide span on lg) */}
          <div className="sm:col-span-2 lg:col-span-3">
            <SpotlightCard className="h-full p-6 rounded-3xl border border-[#cfe2fb] dark:border-white/10 bg-white/70 dark:bg-white/[0.04] backdrop-blur-md shadow-[0_18px_40px_-26px_rgba(17,70,184,0.45)] hover:border-[#5aa6f7] hover:bg-white transition-colors flex flex-col sm:flex-row items-center justify-between gap-6">
              <div className="flex items-start gap-4">
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-[0_8px_20px_-8px_rgba(17,70,184,0.8)] shrink-0"
                  style={ICON_BADGE_STYLE}
                >
                  <BookOpen className="w-6 h-6" strokeWidth={1.75} />
                </div>
                <div>
                  <h3 className="font-display text-base font-semibold text-[#0a2a72] dark:text-white mb-1">
                    Free Core &amp; Open Curation
                  </h3>
                  <p className="text-xs text-[#4a6490] dark:text-white/65 leading-relaxed max-w-xl">
                    Every core phase is built around free videos and official docs — no subscriptions or paywalls required.
                    Optional paid courses are listed separately at the end of each track.
                  </p>
                </div>
              </div>

              <div className="shrink-0 font-medium tabular-nums tracking-[0.04em] text-xs text-[#1146b8] dark:text-[#9cc9ff] px-3.5 py-1.5 rounded-full bg-[#e3efff] dark:bg-white/10">
                Free Core · 0 Ads · Open Source
              </div>
            </SpotlightCard>
          </div>
        </div>
      </div>
    </section>
  )
}
