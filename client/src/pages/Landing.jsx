import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { ScrollTrigger } from '../lib/gsapSetup'
import { useAuth } from '../contexts/AuthContext'
import { useProfile } from '../contexts/ProfileContext'
import LandingNav from '../components/landing/LandingNav'
import Hero from '../components/landing/Hero'
import StatsStrip from '../components/landing/StatsStrip'
import TracksGrid from '../components/landing/TracksGrid'
import HowItWorksPinned from '../components/landing/HowItWorksPinned'
import Calibrator from '../components/landing/Calibrator'
import FeatureGrid from '../components/landing/FeatureGrid'
import OpenSourceBand from '../components/landing/OpenSourceBand'
import FAQ from '../components/landing/FAQ'
import Footer from '../components/landing/Footer'
import PaperPlaneTrail from '../components/landing/PaperPlaneTrail'

const GITHUB_URL = 'https://github.com/gouthamkulall615-art/PathForge'

export default function Landing() {
  const { user } = useAuth()
  const { hasProfile } = useProfile()
  const { hash } = useLocation()

  // Let guests take the skill check first without forcing login upfront.
  // Returning users or anyone with a saved path go straight to their path or tracks.
  const startTo = hasProfile ? '/my-path' : user ? '/#tracks' : '/quiz'
  const ctaLabel = hasProfile
    ? 'Continue your path'
    : user
      ? 'Explore tracks'
      : 'Start forging'

  // Keep landing page in its single sky-light theme.
  useEffect(() => {
    document.documentElement.classList.remove('dark')
  }, [])

  // Support scrolling smoothly to hash targets (e.g. /#tracks after login) inside a lazy route.
  useEffect(() => {
    if (!hash) return undefined
    const id = hash.slice(1)
    const timer = setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
    }, 80)
    return () => clearTimeout(timer)
  }, [hash])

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
    <div className="relative min-h-screen bg-[var(--forge-canvas)] text-[var(--forge-ink)]">
      <PaperPlaneTrail />
      <LandingNav
        ctaLabel={ctaLabel}
        githubUrl={GITHUB_URL}
        startTo={startTo}
        showSignIn={!user}
      />
      <main id="main-content">
        {/* 1. Centered Sky Hero */}
        <Hero githubUrl={GITHUB_URL} startTo={startTo} />

        {/* 2. Stats Strip */}
        <StatsStrip />

        {/* 3. Tracks Grid (all 10 course cards) */}
        <TracksGrid />

        {/* 4. How It Works (Auto-playing 3-step stepper + live mini demo) */}
        <HowItWorksPinned />

        {/* 5. Interactive Calibrator */}
        <Calibrator />

        {/* 6. Bento Feature Grid */}
        <FeatureGrid />

        {/* 7. Open Source & Developer Band */}
        <OpenSourceBand />

        {/* 8. FAQ Accordion */}
        <FAQ />
      </main>
      {/* 9. Dusk Footer */}
      <Footer githubUrl={GITHUB_URL} startTo={startTo} />
    </div>
  )
}
