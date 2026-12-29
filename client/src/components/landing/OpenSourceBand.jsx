import { GitBranch, ExternalLink, Heart } from 'lucide-react'

const TECH = [
  'React 19',
  'Vite 8',
  'Tailwind CSS 4',
  'Express',
  'MongoDB',
  'GSAP ScrollTrigger',
  'Motion',
]

export default function OpenSourceBand() {
  return (
    <section
      id="open-source"
      aria-labelledby="oss-heading"
      className="relative isolate overflow-hidden py-20 px-4 sm:px-6"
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

      <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-8 sm:gap-12">
        {/* Copy */}
        <div className="flex-1 text-center sm:text-left">
          <div className="flex items-center justify-center sm:justify-start gap-2 mb-2">
            <span className="tabular-nums text-xs text-[#1146b8] dark:text-[#9cc9ff] uppercase tracking-[0.04em] font-semibold">
              Open Source &amp; Built in the Open
            </span>
          </div>
          <h2
            id="oss-heading"
            className="font-display text-xl sm:text-3xl font-bold text-[#0a2a72] dark:text-white tracking-tight mb-2"
          >
            Built for developers, by developers.
          </h2>
          <p className="text-sm text-[#35507f] dark:text-white/70 leading-relaxed mb-4 max-w-lg">
            PathForge is completely free under the MIT license. All tracks, curriculum phases, and algorithmic
            node layouts live in public code. Contributions to curricula, resources, and translations are always welcome.
          </p>

          <div className="flex flex-wrap gap-1.5 justify-center sm:justify-start">
            {TECH.map((t) => (
              <span
                key={t}
                className="font-medium tabular-nums tracking-[0.04em] text-[10px] px-2.5 py-1 rounded-full bg-[#e3efff] dark:bg-white/10 text-[#1146b8] dark:text-[#9cc9ff]"
              >
                {t}
              </span>
            ))}
          </div>
        </div>

        {/* GitHub Action Card */}
        <div className="flex flex-col gap-2 shrink-0">
          <a
            href="https://github.com/gouthamkulall615-art/PathForge"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-3.5 px-5 py-3.5 rounded-3xl border border-[#cfe2fb] dark:border-white/10 bg-white/75 dark:bg-white/[0.04] backdrop-blur-md hover:border-[#5aa6f7] hover:bg-white transition-all group shadow-[0_18px_40px_-26px_rgba(17,70,184,0.45)]"
            aria-label="View PathForge source on GitHub (opens in new tab)"
          >
            <span
              className="flex h-10 w-10 items-center justify-center rounded-2xl text-white shadow-[0_8px_20px_-8px_rgba(17,70,184,0.8)]"
              style={{ background: 'linear-gradient(160deg, #5aa6f7 0%, #1146b8 100%)' }}
            >
              <GitBranch className="w-5 h-5" strokeWidth={1.75} />
            </span>
            <div className="text-left">
              <div className="text-sm font-semibold text-[#0a2a72] dark:text-white">Star on GitHub</div>
              <div className="text-xs text-[#4a6490] dark:text-white/65 font-medium tabular-nums">pathforge / core</div>
            </div>
            <ExternalLink
              className="w-3.5 h-3.5 text-[#4a6490] group-hover:text-[#1146b8] transition-colors ml-2"
              strokeWidth={1.75}
            />
          </a>

          <div className="text-center font-medium tabular-nums text-[10px] text-[#4a6490] dark:text-white/60 flex items-center justify-center gap-1">
            <Heart className="w-3 h-3 text-[#1146b8] dark:text-[#9cc9ff]" fill="currentColor" />
            <span>Contributions welcome via Pull Request</span>
          </div>
        </div>
      </div>
    </section>
  )
}
