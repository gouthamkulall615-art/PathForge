// client/src/components/landing/Hero.jsx
// Centered hero on a layered sky: deep blue at the top, clouds drifting at three depths,
// a cloud bank at the bottom that melts into the next section.
//
// Usage:  <Hero githubUrl="https://github.com/you/pathforge"><ForgeHeroMap /></Hero>
// The children slot is optional (it renders in a frosted panel over the cloud bank).

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import Magnet from '../reactbits/Magnet'

const _m = motion

/* A cloud is a cluster of soft radial puffs: [left%, top%, width%, height%] */
const PUFFS = [
  [0, 38, 34, 62],
  [18, 16, 38, 84],
  [40, 0, 40, 100],
  [62, 14, 36, 86],
  [80, 36, 30, 64],
  [30, 50, 48, 50],
]

function Cloud({ className = '', style, duration = 30, delay = 0, tint = '255,255,255' }) {
  return (
    <div
      aria-hidden="true"
      className={`pf-cloud absolute ${className}`}
      style={{ ...style, animationDuration: `${duration}s`, animationDelay: `${delay}s` }}
    >
      {PUFFS.map(([l, t, w, h], i) => (
        <span
          key={i}
          className="absolute block rounded-full"
          style={{
            left: `${l}%`,
            top: `${t}%`,
            width: `${w}%`,
            height: `${h}%`,
            background: `radial-gradient(closest-side, rgba(${tint},0.95) 0%, rgba(${tint},0.7) 45%, rgba(${tint},0) 100%)`,
          }}
        />
      ))}
    </div>
  )
}

export default function Hero({
  children,
  githubUrl = 'https://github.com/gouthamkulall615-art/PathForge',
  startTo = '/login',
}) {
  const reduce = useReducedMotion()

  // Clouds pause once scrolled past the hero fold, and resume at the top.
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    const check = () => setPaused(window.scrollY > 120)
    check()
    window.addEventListener('scroll', check, { passive: true })
    return () => window.removeEventListener('scroll', check)
  }, [])

  return (
    <section
      id="hero"
      aria-labelledby="hero-heading"
      className={`relative isolate overflow-hidden text-white ${paused ? 'pf-paused' : ''}`}
    >
      {/* Sky */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-30"
        style={{
          background:
            'linear-gradient(180deg, #0a2a72 0%, #1146b8 22%, #1d6fe0 48%, #5aa6f7 72%, #b9dcff 92%)',
        }}
      />
      {/* Soft sun glow behind the headline */}
      <div
        aria-hidden="true"
        className="absolute left-1/2 top-[18%] -z-20 h-[60vmin] w-[90vmin] -translate-x-1/2 rounded-full"
        style={{
          background:
            'radial-gradient(closest-side, rgba(140,195,255,0.55), rgba(140,195,255,0) 70%)',
        }}
      />

      {/* Far clouds: small, faint, slow */}
      <Cloud className="-z-20 left-[8%] top-[14%] h-24 w-64 opacity-40" duration={38} delay={-10} />
      <Cloud className="-z-20 right-[6%] top-[20%] h-20 w-56 opacity-35" duration={44} delay={-24} />
      <Cloud className="-z-20 left-[44%] top-[7%] h-16 w-44 opacity-30" duration={52} delay={-15} />

      {/* Mid clouds: flank the headline */}
      <Cloud className="-z-10 -left-[6%] top-[40%] h-44 w-[34rem] opacity-80" duration={26} delay={-8} />
      <Cloud className="-z-10 -right-[8%] top-[34%] h-48 w-[38rem] opacity-80" duration={32} delay={-18} />

      {/* Content */}
      <div className="relative mx-auto flex min-h-[100svh] max-w-6xl flex-col items-center px-6 pb-40 pt-[22vh] text-center sm:pt-[24vh]">
        <motion.div
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, ease: 'easeOut' }}
          className="flex flex-col items-center"
        >
          <h1
            id="hero-heading"
            className="font-display max-w-5xl text-balance font-bold"
            style={{
              fontFamily: "var(--font-display, 'Bricolage Grotesque'), ui-sans-serif, system-ui, sans-serif",
              fontSize: 'clamp(3.25rem, 9.5vw, 8rem)',
              lineHeight: 0.95,
              letterSpacing: '-0.035em',
              textShadow: '0 2px 40px rgba(6,28,90,0.35)',
            }}
          >
            Forge your engineering path.
          </h1>

          <p
            className="mt-8 max-w-xl text-pretty text-lg font-medium leading-relaxed text-white sm:text-xl"
            style={{ textShadow: '0 2px 18px rgba(6,28,90,0.48), 0 1px 2px rgba(6,28,90,0.35)' }}
          >
            Take a short skill check and get a roadmap built around what you already know,
            with free videos and docs for every step.
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Magnet strength={0.3} className="inline-block p-2 -m-2">
              <Link
                to={startTo}
                onClick={(e) => {
                  if (startTo === '/#tracks' && typeof window !== 'undefined' && window.location.pathname === '/') {
                    e.preventDefault()
                    document.getElementById('tracks')?.scrollIntoView({ behavior: 'smooth' })
                  }
                }}
                className="inline-flex items-center justify-center rounded-full bg-white px-8 py-4 text-base font-semibold text-[#0a2a72] shadow-[0_10px_30px_-8px_rgba(6,28,90,0.5)] transition hover:bg-[#eef6ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#1146b8]"
              >
                Start forging
              </Link>
            </Magnet>
            <a
              href={githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-white/45 bg-white/10 px-8 py-4 text-base font-medium text-white backdrop-blur-md transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#1146b8]"
            >
              View on GitHub
            </a>
          </div>
        </motion.div>

        {children && (
          <div className="relative z-20 mt-20 w-full max-w-5xl rounded-3xl border border-white/50 bg-white/75 p-4 shadow-[0_40px_90px_-24px_rgba(6,28,90,0.55)] backdrop-blur-xl sm:p-6">
            {children}
          </div>
        )}
      </div>

      {/* Front cloud bank: sits on the bottom edge and blends into the page */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[34vh]">
        <Cloud className="-left-[10%] bottom-[-18%] h-[75%] w-[55%]" duration={20} delay={-4} tint="244,249,255" />
        <Cloud className="left-[22%] bottom-[-26%] h-[85%] w-[60%]" duration={24} delay={-12} tint="255,255,255" />
        <Cloud className="right-[-8%] bottom-[-20%] h-[80%] w-[58%]" duration={22} delay={-7} tint="244,249,255" />
        <Cloud className="left-[48%] bottom-[-30%] h-[70%] w-[50%]" duration={28} delay={-16} tint="255,255,255" />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-24 bg-gradient-to-b from-transparent to-[#f5f7fa]"
      />
    </section>
  )
}
