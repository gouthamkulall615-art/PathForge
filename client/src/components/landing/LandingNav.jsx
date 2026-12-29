// client/src/components/landing/LandingNav.jsx
// Floating pill navbar powered by React Bits <PillNav /> (single light/sky theme).
// Over the blue sky hero it uses frosted deep-sky glass with white text;
// after the hero it switches to light glass with navy text and blue highlights.

import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { GitBranch } from 'lucide-react'
import PillNav from '../reactbits/PillNav'

const NAV_ITEMS = [
  { label: 'Tracks', href: '#tracks' },
  { label: 'How it works', href: '#how-it-works' },
  { label: 'Calibrator', href: '#calibrator' },
  { label: 'Features', href: '#features' },
  { label: 'FAQ', href: '#faq' },
]

const SECTION_IDS = NAV_ITEMS.map((item) => item.href.slice(1))

function SmartLink({ href, onClick, ...rest }) {
  const handleClick = (e) => {
    if (href === '/#tracks' && typeof window !== 'undefined' && window.location.pathname === '/') {
      e.preventDefault()
      document.getElementById('tracks')?.scrollIntoView({ behavior: 'smooth' })
    }
    onClick?.(e)
  }

  if (href && href.startsWith('/') && !href.startsWith('/#')) {
    return <Link to={href} onClick={handleClick} {...rest} />
  }
  if (href && /^https?:\/\//.test(href)) {
    return <a href={href} target="_blank" rel="noopener noreferrer" onClick={handleClick} {...rest} />
  }
  return <a href={href} onClick={handleClick} {...rest} />
}

const LOGO_ELEMENT = (
  <img
    src="/favicon.png"
    alt=""
    draggable={false}
    className="h-full w-full rounded-full object-cover"
  />
)

export default function LandingNav({
  ctaLabel = 'Start forging',
  githubUrl = 'https://github.com/gouthamkulall615-art/PathForge',
  startTo = '/quiz',
  showSignIn = false,
}) {
  const [onSky, setOnSky] = useState(true)
  const [activeHref, setActiveHref] = useState('')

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

  // Highlight the section currently visible in the viewport with PillNav's sliding dot.
  useEffect(() => {
    const elements = SECTION_IDS.map((id) => document.getElementById(id)).filter(Boolean)
    if (!elements.length) return undefined

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)
        if (visible.length > 0) {
          setActiveHref(`#${visible[0].target.id}`)
        } else if (window.scrollY < window.innerHeight * 0.5) {
          setActiveHref('')
        }
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0, 0.25, 0.5, 0.75] }
    )

    elements.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [])

  const mobileItems = useMemo(
    () => [
      ...NAV_ITEMS,
      {
        label: 'GitHub',
        href: githubUrl,
        icon: <GitBranch className="h-4 w-4" aria-hidden="true" />,
      },
      ...(showSignIn ? [{ label: 'Sign in', href: '/login' }] : []),
      { label: ctaLabel, href: startTo },
    ],
    [ctaLabel, githubUrl, startTo, showSignIn]
  )

  const pillStyle = useMemo(
    () =>
      onSky
        ? {
          '--pn-mark': '38px',
          '--pn-edge': 'rgba(255, 255, 255, 0.3)',
          '--pn-rim': 'rgba(255, 255, 255, 0.45)',
          '--pn-shadow': '0 12px 40px -12px rgba(6, 28, 90, 0.45)',
          '--pn-tile': 'rgba(255, 255, 255, 0.14)',
          '--pn-tile-rim':
            'inset 0 0 0 1px rgba(255, 255, 255, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.32)',
          '--pn-ring': 'rgba(255, 255, 255, 0.75)',
        }
        : {
          '--pn-mark': '38px',
          '--pn-edge': 'rgba(207, 226, 251, 0.95)',
          '--pn-rim': 'rgba(255, 255, 255, 0.95)',
          '--pn-shadow': '0 12px 40px -16px rgba(17, 70, 184, 0.28)',
          '--pn-tile': 'linear-gradient(180deg, #ffffff 0%, #f2f7ff 100%)',
          '--pn-tile-rim':
            'inset 0 0 0 1px rgba(17, 70, 184, 0.1), inset 0 1px 0 #ffffff, 0 4px 10px -6px rgba(17, 70, 184, 0.22)',
          '--pn-ring': 'rgba(29, 111, 224, 0.55)',
        },
    [onSky]
  )

  const sharedProps = {
    logo: LOGO_ELEMENT,
    logoAlt: 'PathForge home',
    logoHref: '/',
    activeHref,
    linkComponent: SmartLink,
    theme: onSky ? 'dark' : 'light',
    layout: 'split',
    itemStyle: 'pill',
    hoverEffect: 'fill',
    indicator: 'dot',
    surface: 'glass',
    size: 'md',
    barColor: onSky ? 'rgba(10, 42, 114, 0.28)' : 'rgba(255, 255, 255, 0.8)',
    textColor: onSky ? '#ffffff' : '#0a2a72',
    highlightColor: onSky ? '#ffffff' : '#1146b8',
    highlightTextColor: onSky ? '#0a2a72' : '#ffffff',
    style: pillStyle,
    ariaLabel: 'Primary',
  }

  const actionGlass = onSky
    ? 'border-white/30 bg-[#0a2a72]/[0.28] text-white shadow-[0_12px_40px_-12px_rgba(6,28,90,0.45),inset_0_1px_0_rgba(255,255,255,0.45)] hover:bg-white/20'
    : 'border-[#cfe2fb] bg-white/80 text-[#0a2a72] shadow-[0_12px_40px_-16px_rgba(17,70,184,0.28),inset_0_1px_0_rgba(255,255,255,0.95)] hover:bg-[#1d6fe0]/10'

  return (
    <header className="fixed inset-x-0 top-3.5 z-50 px-4">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#0A66C2] focus:text-white focus:text-sm focus:font-medium"
      >
        Skip to content
      </a>

      {/* Desktop: PillNav (logo bubble + full-width pill bar) + GitHub & primary CTA */}
      <div className="mx-auto hidden max-w-6xl items-center justify-between gap-3 lg:flex">
        <PillNav {...sharedProps} items={NAV_ITEMS} collapse="never" fullWidth />

        <div className="flex shrink-0 items-center gap-2">
          <a
            href={githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="PathForge on GitHub"
            className={`flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-xl backdrop-saturate-150 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5aa6f7] ${actionGlass}`}
          >
            <GitBranch className="h-4 w-4" aria-hidden="true" />
          </a>

          {showSignIn && (
            <Link
              to="/login"
              className={`inline-flex h-11 items-center rounded-full border px-4 text-sm font-semibold whitespace-nowrap backdrop-blur-xl backdrop-saturate-150 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5aa6f7] ${actionGlass}`}
            >
              Sign in
            </Link>
          )}

          <Link
            to={startTo}
            onClick={(e) => {
              if (startTo === '/#tracks' && typeof window !== 'undefined' && window.location.pathname === '/') {
                e.preventDefault()
                document.getElementById('tracks')?.scrollIntoView({ behavior: 'smooth' })
              }
            }}
            className={`inline-flex h-11 items-center rounded-full px-6 text-sm font-semibold whitespace-nowrap transition-[filter,background-color] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5aa6f7] ${onSky
                ? 'bg-white text-[#0a2a72] shadow-[0_8px_20px_-8px_rgba(6,28,90,0.5)] hover:bg-[#eef6ff]'
                : 'text-white shadow-[0_8px_20px_-8px_rgba(17,70,184,0.8)] hover:brightness-110'
              }`}
            style={
              onSky
                ? undefined
                : { background: 'linear-gradient(160deg, #3b8ff2 0%, #1146b8 100%)' }
            }
          >
            {ctaLabel}
          </Link>
        </div>
      </div>

      {/* Mobile & tablet: full-width PillNav folding into its morphing capsule panel */}
      <div className="mx-auto max-w-6xl lg:hidden">
        <PillNav {...sharedProps} items={mobileItems} collapse="always" />
      </div>
    </header>
  )
}
