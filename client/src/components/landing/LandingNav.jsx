// client/src/components/landing/LandingNav.jsx
// Floating pill navbar with a frosted-glass finish.
// Over the blue sky hero it is white-on-glass; after the hero it switches to light glass with navy text.

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Route, GitBranch, Moon, Sun, Menu, X } from 'lucide-react'

const _m = motion

const LINKS = [
  { label: 'Tracks', href: '#tracks' },
  { label: 'How it works', href: '#how-it-works' },
  { label: 'The Heat', href: '#the-heat' },
  { label: 'Calibrator', href: '#calibrator' },
  { label: 'Features', href: '#features' },
  { label: 'FAQ', href: '#faq' },
]

const DISPLAY = "var(--font-display, 'Bricolage Grotesque'), ui-sans-serif, system-ui, sans-serif"

export default function LandingNav({
  ctaLabel = 'Start forging',
  isDark = false,
  onToggleTheme = () => {},
  githubUrl = 'https://github.com/gouthamkulall615-art/PathForge',
  startTo = '/app',
}) {
  const [onSky, setOnSky] = useState(true) // true while the blue hero is behind the bar
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const check = () => setOnSky(window.scrollY < window.innerHeight * 0.7)
    check()
    window.addEventListener('scroll', check, { passive: true })
    window.addEventListener('resize', check)
    return () => {
      window.removeEventListener('scroll', check)
      window.removeEventListener('resize', check)
    }
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  /* Colour sets: over sky vs. over the light/dark page */
  const glass = onSky
    ? 'border-white/35 bg-white/15 shadow-[0_12px_40px_-12px_rgba(6,28,90,0.45),inset_0_1px_0_rgba(255,255,255,0.55)]'
    : 'border-[#cfe2fb] bg-white/70 shadow-[0_12px_40px_-16px_rgba(17,70,184,0.35),inset_0_1px_0_rgba(255,255,255,0.9)] dark:border-white/10 dark:bg-[#0b0d14]/60 dark:shadow-[0_12px_40px_-12px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.08)]'
  const text = onSky ? 'text-white' : 'text-[#0a2a72] dark:text-white'
  const hover = onSky ? 'hover:bg-white/20' : 'hover:bg-[#1d6fe0]/10 dark:hover:bg-white/10'
  const focus =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5aa6f7] focus-visible:ring-offset-0'

  return (
    <header className="fixed inset-x-0 top-4 z-50 px-4">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#0A66C2] focus:text-white focus:text-sm focus:font-medium"
      >
        Skip to content
      </a>

      <nav
        aria-label="Primary"
        className={`relative mx-auto flex max-w-6xl items-center justify-between rounded-full border px-3 py-2.5 backdrop-blur-xl backdrop-saturate-150 transition-[background-color,border-color,box-shadow] duration-300 ${glass}`}
      >
        {/* Glass sheen */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-b from-white/25 via-transparent to-transparent"
        />

        {/* Logo */}
        <Link to="/" className={`relative flex items-center gap-3 rounded-full py-1 pl-1 pr-3 ${text} ${focus}`}>
          <span
            className="flex h-10 w-10 items-center justify-center rounded-full text-white shadow-[0_6px_16px_-6px_rgba(17,70,184,0.9)]"
            style={{ background: 'linear-gradient(160deg, #5aa6f7 0%, #1146b8 100%)' }}
          >
            <Route className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          </span>
          <span className="text-[1.375rem] font-semibold" style={{ fontFamily: DISPLAY, letterSpacing: '-0.02em' }}>
            PathForge
          </span>
        </Link>

        {/* Desktop links */}
        <ul className="relative hidden items-center gap-1 lg:flex">
          {LINKS.map((l) => (
            <li key={l.href}>
              <a
                href={l.href}
                className={`rounded-full px-4 py-2 text-[1.0625rem] font-medium transition-colors ${text} ${hover} ${focus}`}
              >
                {l.label}
              </a>
            </li>
          ))}
        </ul>

        {/* Actions */}
        <div className="relative flex items-center gap-1.5">
          <a
            href={githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="PathForge on GitHub"
            className={`hidden h-11 w-11 items-center justify-center rounded-full transition-colors sm:flex ${text} ${hover} ${focus}`}
          >
            <GitBranch className="h-5 w-5" aria-hidden="true" />
          </a>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className={`hidden h-11 w-11 items-center justify-center rounded-full transition-colors sm:flex ${text} ${hover} ${focus}`}
          >
            {isDark ? <Sun className="h-5 w-5" aria-hidden="true" /> : <Moon className="h-5 w-5" aria-hidden="true" />}
          </button>

          <Link
            to={startTo}
            className={`ml-1 rounded-full px-6 py-2.5 text-base font-semibold transition-colors ${focus} ${
              onSky
                ? 'bg-white text-[#0a2a72] shadow-[0_8px_20px_-8px_rgba(6,28,90,0.5)] hover:bg-[#eef6ff]'
                : 'text-white shadow-[0_8px_20px_-8px_rgba(17,70,184,0.8)] hover:brightness-110'
            }`}
            style={onSky ? undefined : { background: 'linear-gradient(160deg, #3b8ff2 0%, #1146b8 100%)' }}
          >
            {ctaLabel}
          </Link>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors lg:hidden ${text} ${hover} ${focus}`}
          >
            {open ? <X className="h-6 w-6" aria-hidden="true" /> : <Menu className="h-6 w-6" aria-hidden="true" />}
          </button>
        </div>
      </nav>

      {/* Mobile drawer */}
      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="mx-auto mt-2 max-w-6xl rounded-3xl border border-white/40 bg-white/80 p-3 shadow-[0_24px_60px_-20px_rgba(6,28,90,0.5)] backdrop-blur-xl backdrop-saturate-150 dark:border-white/10 dark:bg-[#0b0d14]/80 lg:hidden"
          >
            <ul className="flex flex-col">
              {LINKS.map((l) => (
                <li key={l.href}>
                  <a
                    href={l.href}
                    onClick={() => setOpen(false)}
                    className="block rounded-2xl px-4 py-3 text-lg font-medium text-[#0a2a72] hover:bg-[#1d6fe0]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5aa6f7] dark:text-white dark:hover:bg-white/10"
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex items-center gap-2 border-t border-[#cfe2fb] px-1 pt-3 dark:border-white/10">
              <a
                href={githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-11 items-center gap-2 rounded-full px-4 text-base font-medium text-[#0a2a72] hover:bg-[#1d6fe0]/10 dark:text-white dark:hover:bg-white/10"
              >
                <GitBranch className="h-5 w-5" aria-hidden="true" /> GitHub
              </a>
              <button
                type="button"
                onClick={onToggleTheme}
                className="flex h-11 items-center gap-2 rounded-full px-4 text-base font-medium text-[#0a2a72] hover:bg-[#1d6fe0]/10 dark:text-white dark:hover:bg-white/10"
              >
                {isDark ? <Sun className="h-5 w-5" aria-hidden="true" /> : <Moon className="h-5 w-5" aria-hidden="true" />}
                {isDark ? 'Light' : 'Dark'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
