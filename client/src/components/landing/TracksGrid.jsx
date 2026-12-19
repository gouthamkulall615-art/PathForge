// client/src/components/landing/TracksGrid.jsx
// Matches the sky hero: same display font, same blues, soft glass cards.

import { Link } from 'react-router-dom'
import {
  Code2,
  Server,
  Cpu,
  Terminal,
  ShieldCheck,
  PenTool,
  BarChart3,
  Smartphone,
  Cloud,
  Blocks,
} from 'lucide-react'
import { FIELDS as fields } from '../../data/fields'

const ICONS = {
  frontend: Code2,
  backend: Server,
  ml: Cpu,
  devops: Terminal,
  cyber: ShieldCheck,
  uxdesign: PenTool,
  datascience: BarChart3,
  mobile: Smartphone,
  cloud: Cloud,
  blockchain: Blocks,
}

/* "3–5 weeks" -> [3, 5]; "4 weeks" -> [4, 4] */
function parseWeeks(str = '') {
  const m = String(str).match(/(\d+)\s*[–-]\s*(\d+)/)
  if (m) return [Number(m[1]), Number(m[2])]
  const n = String(str).match(/(\d+)/)
  return n ? [Number(n[1]), Number(n[1])] : [0, 0]
}

/* Sum every phase so the card shows the whole track, not just phase 1 */
function totalWeeks(field) {
  const [lo, hi] = (field.phases ?? []).reduce(
    ([a, b], p) => {
      const [x, y] = parseWeeks(p.duration)
      return [a + x, b + y]
    },
    [0, 0]
  )
  return lo === hi ? `${lo} weeks` : `${lo}–${hi} weeks`
}

function topicCount(field) {
  return (field.phases ?? []).reduce((n, p) => n + (p.topics?.length ?? 0), 0)
}

export default function TracksGrid() {
  return (
    <section
      id="tracks"
      aria-labelledby="tracks-heading"
      className="relative isolate overflow-hidden px-6 pb-28 pt-24 sm:pt-32"
    >
      {/* Continues the hero's sky: faint blue wash that fades into the page */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-b from-[#e3efff] via-[#f5f7fa] to-[#f5f7fa] dark:from-[#0f1b36] dark:via-[#0b0d14] dark:to-[#0b0d14]"
      />
      <div
        aria-hidden="true"
        className="absolute left-1/2 top-0 -z-10 h-[50vmin] w-[110vmin] -translate-x-1/2 rounded-full"
        style={{
          background:
            'radial-gradient(closest-side, rgba(90,166,247,0.28), rgba(90,166,247,0) 70%)',
        }}
      />

      <div className="mx-auto max-w-5xl">
        <header className="mx-auto max-w-2xl text-center">
          <h2
            id="tracks-heading"
            className="font-display text-balance font-bold text-[#0a2a72] dark:text-white"
            style={{
              fontFamily:
                "var(--font-display, 'Bricolage Grotesque'), ui-sans-serif, system-ui, sans-serif",
              fontSize: 'clamp(2.25rem, 5.5vw, 4rem)',
              lineHeight: 1,
              letterSpacing: '-0.03em',
            }}
          >
            Ten tracks, one path at a time.
          </h2>
          <p className="mx-auto mt-6 max-w-xl text-pretty text-lg leading-relaxed text-[#35507f] dark:text-white/70">
            Every track is split into phases, and every phase comes with free
            videos and docs you can start today.
          </p>
        </header>

        <ul className="mt-16 grid gap-4 sm:grid-cols-2">
          {fields.map((field) => {
            const Icon = ICONS[field.id] ?? Code2
            const name = field.name ?? field.title
            return (
              <li key={field.id}>
                <Link
                  to={`/app?q=${encodeURIComponent(name)}`}
                  className="group flex h-full gap-5 rounded-3xl border border-[#cfe2fb] bg-white/70 p-6 shadow-[0_18px_40px_-26px_rgba(17,70,184,0.45)] backdrop-blur-md transition-colors hover:border-[#5aa6f7] hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d6fe0] focus-visible:ring-offset-2 dark:border-white/10 dark:bg-white/[0.04] dark:hover:border-[#5aa6f7]/60 dark:hover:bg-white/[0.07] dark:focus-visible:ring-offset-[#0b0d14]"
                >
                  <span
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white shadow-[0_8px_20px_-8px_rgba(17,70,184,0.8)]"
                    style={{
                      background: 'linear-gradient(160deg, #5aa6f7 0%, #1146b8 100%)',
                    }}
                  >
                    <Icon className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
                  </span>

                  <span className="flex min-w-0 flex-col">
                    <span
                      className="text-xl font-semibold text-[#0a2a72] dark:text-white"
                      style={{
                        fontFamily:
                          "var(--font-display, 'Bricolage Grotesque'), ui-sans-serif, system-ui, sans-serif",
                        letterSpacing: '-0.01em',
                      }}
                    >
                      {name}
                    </span>
                    <span className="mt-1.5 text-[0.95rem] leading-relaxed text-[#4a6490] dark:text-white/65">
                      {field.desc ?? field.description}
                    </span>

                    <span className="mt-4 flex flex-wrap gap-2 text-sm tabular-nums text-[#1146b8] dark:text-[#9cc9ff]">
                      <span className="rounded-full bg-[#e3efff] px-3 py-1 dark:bg-white/10">
                        {field.phases?.length ?? 0} phases
                      </span>
                      <span className="rounded-full bg-[#e3efff] px-3 py-1 dark:bg-white/10">
                        {topicCount(field)} topics
                      </span>
                      <span className="rounded-full bg-[#e3efff] px-3 py-1 dark:bg-white/10">
                        {totalWeeks(field)}
                      </span>
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>

        <p className="mt-10 text-center">
          <Link
            to="/app"
            className="rounded-full px-5 py-2.5 text-base font-semibold text-[#1146b8] underline decoration-[#5aa6f7] decoration-2 underline-offset-4 hover:text-[#0a2a72] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d6fe0] dark:text-[#9cc9ff] dark:hover:text-white"
          >
            Open the full catalog in the app
          </Link>
        </p>
      </div>
    </section>
  )
}
