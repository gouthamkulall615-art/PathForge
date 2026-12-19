import { useEffect } from 'react'
import { ScrollTrigger } from '../lib/gsapSetup'
import { useTheme } from '../contexts/ThemeContext'
import { useAuth } from '../contexts/AuthContext'
import { useProgress } from '../contexts/ProgressContext'
import { useProfile } from '../contexts/ProfileContext'
import LandingNav from '../components/landing/LandingNav'
import Hero from '../components/landing/Hero'
import StatsStrip from '../components/landing/StatsStrip'
import TracksGrid from '../components/landing/TracksGrid'
import HowItWorksPinned from '../components/landing/HowItWorksPinned'
import HeatScrub from '../components/landing/HeatScrub'
import Calibrator from '../components/landing/Calibrator'
import FeatureGrid from '../components/landing/FeatureGrid'
import OpenSourceBand from '../components/landing/OpenSourceBand'
import FAQ from '../components/landing/FAQ'
import FinalCTA from '../components/landing/FinalCTA'
import Footer from '../components/landing/Footer'

const GITHUB_URL = 'https://github.com/gouthamkulall615-art/PathForge'

export default function Landing() {
  const { theme } = useTheme()
  const { user } = useAuth()
  const { completed } = useProgress()
  const { hasProfile } = useProfile()

  const hasPath = Boolean(hasProfile || user?.id || (completed && completed.size > 0))

  // Keep landing page in its single sky-light theme; restore user's theme preference when leaving.
  useEffect(() => {
    document.documentElement.classList.remove('dark')
    return () => {
      document.documentElement.classList.toggle('dark', theme === 'dark')
    }
  }, [theme])

  // Pinned sections in a lazy route: refresh ScrollTrigger after mount and fonts ready
  useEffect(() => {
    ScrollTrigger.refresh()
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => ScrollTrigger.refresh())
    }
    const timer = setTimeout(() => {
      ScrollTrigger.refresh()
    }, 250)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div className="min-h-screen bg-[var(--forge-canvas)] text-[var(--forge-ink)]">
      <LandingNav
        ctaLabel={hasPath ? 'Continue your path' : 'Start forging'}
        githubUrl={GITHUB_URL}
      />
      <main id="main-content">
        {/* 1. Centered Sky Hero */}
        <Hero githubUrl={GITHUB_URL} />

        {/* 2. Stats Strip */}
        <StatsStrip />

        {/* 3. Tracks Grid */}
        <TracksGrid />

        {/* 4. How It Works (Auto-playing 3-step stepper + live mini demo) */}
        <HowItWorksPinned />

        {/* 5. Heat Metaphor (Pinned single-node scrub) */}
        <HeatScrub />

        {/* 6. Interactive Calibrator */}
        <Calibrator />

        {/* 7. Bento Feature Grid */}
        <FeatureGrid />

        {/* 8. Open Source & Developer Band */}
        <OpenSourceBand />

        {/* 9. FAQ Accordion */}
        <FAQ />

        {/* 10. Final Call To Action */}
        <FinalCTA />
      </main>
      {/* 11. Minimal Footer */}
      <Footer />
    </div>
  )
}
