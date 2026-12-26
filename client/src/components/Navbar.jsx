import { useState, useEffect, useRef, useMemo } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useProfile } from '../contexts/ProfileContext'
import { useProgress } from '../contexts/ProgressContext'
import { getStreakStats } from '../lib/streakStats'
import { Menu, X, LogIn, LogOut, Compass, RotateCcw, Search, Flame, User } from 'lucide-react'

function getInitials(name) {
  if (!name) return 'U'
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export default function Navbar({ activeSection, onNavigate, onOpenSearch }) {
  const { user, logout, isGoogleConfigured } = useAuth()
  const { hasProfile } = useProfile()
  const { completed, topicCompletedAt } = useProgress()
  const navigate = useNavigate()
  const location = useLocation()

  const [mobileOpen, setMobileOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [failedAvatarUrl, setFailedAvatarUrl] = useState(null)
  const userMenuRef = useRef(null)

  const { currentStreak } = useMemo(
    () => getStreakStats(topicCompletedAt, completed, [], { weeks: 1, recentLimit: 0 }),
    [topicCompletedAt, completed]
  )

  const navLinks = [
    ...(hasProfile ? [{ label: 'My Path', id: 'mypath', to: '/my-path' }] : []),
    { label: 'Tracks', id: 'tracks', to: '/#tracks' },
    { label: 'Skill check', id: 'quiz', to: '/quiz' },
  ]

  const isAvatarValid = Boolean(user?.picture && failedAvatarUrl !== user.picture)

  useEffect(() => {
    if (!userMenuOpen) return

    const handleClickOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false)
      }
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setUserMenuOpen(false)
      }
    }

    document.addEventListener('pointerdown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [userMenuOpen])

  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [mobileOpen])

  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape') setMobileOpen(false)
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [])

  const go = (link) => {
    if (onNavigate) {
      onNavigate(link.id)
    } else {
      navigate(link.to)
    }
  }

  return (
    <>
      <header className="sticky top-0 z-40 px-4 pt-3.5 pb-1">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between h-14 px-3 sm:px-4 rounded-full border border-[#cfe2fb] bg-white/80 backdrop-blur-xl shadow-[0_12px_40px_-16px_rgba(17,70,184,0.28),inset_0_1px_0_rgba(255,255,255,0.95)]">
            {/* Left: Mobile menu button + Brand */}
            <div className="flex items-center gap-2.5">
              <button
                onClick={() => setMobileOpen(true)}
                className="md:hidden p-2 text-[#35507f] hover:text-[#0a2a72] hover:bg-[#e3efff] rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1d6fe0]"
                aria-label="Open navigation menu"
              >
                <Menu className="h-4 w-4" strokeWidth={1.75} />
              </button>

              <Link
                to="/"
                className="flex items-center gap-2.5 text-left rounded-full pr-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1d6fe0]"
              >
                <img
                  src="/favicon.png"
                  alt=""
                  aria-hidden="true"
                  className="w-8 h-8 rounded-full object-cover ring-1 ring-[#0a2a72]/15 shadow-[0_6px_16px_-6px_rgba(17,70,184,0.75)]"
                />
                <div className="flex items-baseline gap-1.5">
                  <span className="font-display text-base font-semibold text-[#0a2a72] tracking-tight">
                    PathForge
                  </span>
                  <span className="hidden sm:inline-block text-[11px] font-medium tabular-nums text-[#4a6490]">
                    roadmaps
                  </span>
                </div>
              </Link>
            </div>

            {/* Center: Desktop links */}
            <nav aria-label="App navigation" className="hidden md:flex items-center gap-1 p-1 rounded-full bg-[#e3efff]/60 border border-[#cfe2fb]/70">
              {navLinks.map((link) => {
                const isActive = activeSection === link.id
                return (
                  <button
                    key={link.id}
                    type="button"
                    onClick={() => go(link)}
                    className={`px-4 py-1.5 text-sm rounded-full transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1d6fe0] ${
                      isActive
                        ? 'font-semibold text-white shadow-[0_8px_18px_-8px_rgba(17,70,184,0.85)]'
                        : 'font-medium text-[#35507f] hover:text-[#0a2a72] hover:bg-white/75'
                    }`}
                    style={
                      isActive
                        ? { background: 'linear-gradient(160deg, #5aa6f7 0%, #1146b8 100%)' }
                        : undefined
                    }
                  >
                    {link.label}
                  </button>
                )
              })}
            </nav>

            {/* Right: Search trigger + Streak flame + Auth Profile */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              {onOpenSearch && (
                <button
                  type="button"
                  onClick={onOpenSearch}
                  aria-label="Search tracks, topics, and resources (Ctrl+K)"
                  title="Search (Ctrl+K)"
                  className="inline-flex items-center gap-2 h-9 px-2.5 sm:px-3 rounded-full border border-[#cfe2fb] bg-[#f5f7fa]/85 hover:bg-white hover:border-[#5aa6f7] text-[#35507f] hover:text-[#0a2a72] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1d6fe0]"
                >
                  <Search className="h-3.5 w-3.5 text-[#1146b8]" strokeWidth={1.9} />
                  <span className="hidden lg:inline text-xs font-medium">Search</span>
                  <kbd className="hidden lg:inline-flex items-center px-1.5 py-0.5 rounded bg-white border border-[#cfe2fb] text-[10px] font-semibold text-[#4a6490] leading-none">
                    Ctrl K
                  </kbd>
                </button>
              )}

              <Link
                to="/profile"
                aria-label={`View profile and activity (${currentStreak}-day streak)`}
                title={`${currentStreak}-day streak — view profile & activity heatmap`}
                className={`inline-flex items-center gap-1 h-9 px-2.5 rounded-full border text-xs font-semibold tabular-nums transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1d6fe0] ${
                  activeSection === 'profile'
                    ? 'border-[#5aa6f7] bg-[#e3efff] text-[#0a2a72]'
                    : currentStreak > 0
                      ? 'border-amber-300/80 bg-amber-50 text-amber-800 hover:border-amber-400'
                      : 'border-[#cfe2fb] bg-[#f5f7fa]/85 text-[#4a6490] hover:bg-white hover:border-[#5aa6f7] hover:text-[#0a2a72]'
                }`}
              >
                <Flame
                  className={`h-3.5 w-3.5 ${currentStreak > 0 ? 'text-amber-600' : 'text-[#8aa0c4]'}`}
                  strokeWidth={1.9}
                />
                <span>{currentStreak}</span>
              </Link>

              {user ? (
                <div className="relative" ref={userMenuRef}>
                  <button
                    onClick={() => setUserMenuOpen((prev) => !prev)}
                    className="flex items-center gap-2 p-0.5 rounded-full hover:ring-2 hover:ring-[#5aa6f7]/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1d6fe0] transition-all"
                    aria-label="User account menu"
                    aria-expanded={userMenuOpen}
                    aria-haspopup="true"
                  >
                    {isAvatarValid ? (
                      <img
                        src={user.picture}
                        alt={user.name}
                        onError={() => setFailedAvatarUrl(user.picture)}
                        className="w-8 h-8 rounded-full object-cover border border-[#cfe2fb]"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div
                        className="w-8 h-8 rounded-full text-white flex items-center justify-center tabular-nums tracking-[0.04em] text-[11px] font-semibold shadow-[0_6px_14px_-6px_rgba(17,70,184,0.8)]"
                        style={{ background: 'linear-gradient(160deg, #5aa6f7 0%, #1146b8 100%)' }}
                      >
                        {getInitials(user.name)}
                      </div>
                    )}
                  </button>

                  {userMenuOpen && (
                    <div
                      role="menu"
                      aria-orientation="vertical"
                      className="absolute right-0 top-full mt-2 w-56 rounded-2xl bg-white/95 backdrop-blur-xl border border-[#cfe2fb] shadow-[0_18px_40px_-20px_rgba(17,70,184,0.45)] p-1.5 z-50"
                    >
                      <div className="px-2.5 py-2">
                        <p className="text-xs font-semibold text-[#0a2a72] truncate">
                          {user.name}
                        </p>
                        <p className="text-[11px] font-medium tabular-nums text-[#4a6490] truncate mt-0.5">
                          {user.email}
                        </p>
                      </div>

                      <div className="h-px bg-[#cfe2fb]/70 my-1" />

                      <button
                        onClick={() => {
                          setUserMenuOpen(false)
                          navigate('/profile')
                        }}
                        role="menuitem"
                        className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs text-[#35507f] hover:text-[#0a2a72] hover:bg-[#e3efff]/70 rounded-xl transition-colors text-left"
                      >
                        <User className="h-3.5 w-3.5 text-[#1146b8]" strokeWidth={1.75} />
                        <span>Profile &amp; streaks</span>
                      </button>

                      {hasProfile && (
                        <button
                          onClick={() => {
                            setUserMenuOpen(false)
                            navigate('/my-path')
                          }}
                          role="menuitem"
                          className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs text-[#35507f] hover:text-[#0a2a72] hover:bg-[#e3efff]/70 rounded-xl transition-colors text-left"
                        >
                          <Compass className="h-3.5 w-3.5 text-[#1146b8]" strokeWidth={1.75} />
                          <span>My Personalized Path</span>
                        </button>
                      )}

                      <button
                        onClick={() => {
                          setUserMenuOpen(false)
                          navigate('/quiz')
                        }}
                        role="menuitem"
                        className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs text-[#35507f] hover:text-[#0a2a72] hover:bg-[#e3efff]/70 rounded-xl transition-colors text-left"
                      >
                        <RotateCcw className="h-3.5 w-3.5 text-[#4a6490]" strokeWidth={1.75} />
                        <span>Retake assessment</span>
                      </button>

                      <div className="h-px bg-[#cfe2fb]/70 my-1" />

                      <button
                        onClick={() => {
                          setUserMenuOpen(false)
                          logout('manual')
                        }}
                        role="menuitem"
                        className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs text-[#35507f] hover:text-red-600 hover:bg-red-500/10 rounded-xl transition-colors text-left"
                      >
                        <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
                        <span>Sign out</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <Link
                  to="/login"
                  state={{ from: location.pathname }}
                  className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 text-xs font-semibold rounded-full text-white shadow-[0_8px_20px_-8px_rgba(17,70,184,0.85)] hover:brightness-110 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1d6fe0]"
                  style={{ background: 'linear-gradient(160deg, #5aa6f7 0%, #1146b8 100%)' }}
                >
                  <LogIn className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>{isGoogleConfigured ? 'Sign in' : 'Login'}</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="absolute inset-0 bg-[#0a2a72]/25 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileOpen(false)}
          />

          <div className="absolute top-0 left-0 h-full w-72 bg-[#f5f7fa] border-r border-[#cfe2fb] shadow-xl flex flex-col">
            <div className="flex items-center justify-between px-4 h-16 border-b border-[#cfe2fb]">
              <Link
                to="/"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5"
              >
                <img
                  src="/favicon.png"
                  alt=""
                  aria-hidden="true"
                  className="w-7 h-7 rounded-full object-cover ring-1 ring-[#0a2a72]/15"
                />
                <span className="font-display text-base font-semibold text-[#0a2a72]">
                  PathForge
                </span>
              </Link>
              <button
                onClick={() => setMobileOpen(false)}
                className="p-1.5 text-[#35507f] hover:text-[#0a2a72] hover:bg-[#e3efff] rounded-full"
                aria-label="Close navigation menu"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            <nav className="flex-1 px-3 py-3 space-y-1">
              {navLinks.map((link) => {
                const isActive = activeSection === link.id
                return (
                  <button
                    key={link.id}
                    type="button"
                    onClick={() => {
                      go(link)
                      setMobileOpen(false)
                    }}
                    className={`w-full text-left px-3.5 py-2.5 text-sm rounded-2xl transition-all ${
                      isActive
                        ? 'font-semibold text-white shadow-[0_8px_18px_-8px_rgba(17,70,184,0.85)]'
                        : 'font-medium text-[#35507f] hover:text-[#0a2a72] hover:bg-[#e3efff]/70'
                    }`}
                    style={
                      isActive
                        ? { background: 'linear-gradient(160deg, #5aa6f7 0%, #1146b8 100%)' }
                        : undefined
                    }
                  >
                    {link.label}
                  </button>
                )
              })}

              <Link
                to="/profile"
                onClick={() => setMobileOpen(false)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 text-sm rounded-2xl transition-all ${
                  activeSection === 'profile'
                    ? 'font-semibold text-white shadow-[0_8px_18px_-8px_rgba(17,70,184,0.85)]'
                    : 'font-medium text-[#35507f] hover:text-[#0a2a72] hover:bg-[#e3efff]/70'
                }`}
                style={
                  activeSection === 'profile'
                    ? { background: 'linear-gradient(160deg, #5aa6f7 0%, #1146b8 100%)' }
                    : undefined
                }
              >
                <span>Profile &amp; streaks</span>
                <span className="inline-flex items-center gap-1 text-xs tabular-nums">
                  <Flame
                    className={`h-3.5 w-3.5 ${
                      activeSection === 'profile'
                        ? 'text-white'
                        : currentStreak > 0
                          ? 'text-amber-600'
                          : 'text-[#8aa0c4]'
                    }`}
                    strokeWidth={1.9}
                  />
                  {currentStreak}
                </span>
              </Link>

              {onOpenSearch && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false)
                    onOpenSearch()
                  }}
                  className="w-full flex items-center gap-2 px-3.5 py-2.5 text-sm font-medium text-[#35507f] hover:text-[#0a2a72] hover:bg-[#e3efff]/70 rounded-2xl transition-all"
                >
                  <Search className="h-4 w-4 text-[#1146b8]" strokeWidth={1.75} />
                  <span>Search</span>
                </button>
              )}
            </nav>

            <div className="px-3 py-3 border-t border-[#cfe2fb] space-y-2">
              {user ? (
                <div className="p-3 rounded-2xl bg-white/80 border border-[#cfe2fb] space-y-2">
                  <div className="flex items-center gap-2.5">
                    {isAvatarValid ? (
                      <img
                        src={user.picture}
                        alt={user.name}
                        onError={() => setFailedAvatarUrl(user.picture)}
                        className="w-8 h-8 rounded-full object-cover border border-[#cfe2fb]"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div
                        className="w-8 h-8 rounded-full text-white flex items-center justify-center tabular-nums tracking-[0.04em] text-xs font-semibold"
                        style={{ background: 'linear-gradient(160deg, #5aa6f7 0%, #1146b8 100%)' }}
                      >
                        {getInitials(user.name)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#0a2a72] truncate">
                        {user.name}
                      </p>
                      <p className="text-[11px] font-medium tabular-nums text-[#4a6490] truncate">
                        {user.email}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setMobileOpen(false)
                      navigate('/quiz')
                    }}
                    className="w-full flex items-center justify-center gap-1.5 py-1.5 text-xs text-[#35507f] hover:text-[#0a2a72] hover:bg-[#e3efff]/70 rounded-xl transition-colors"
                  >
                    <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Retake assessment</span>
                  </button>

                  <button
                    onClick={() => {
                      setMobileOpen(false)
                      logout('manual')
                    }}
                    className="w-full flex items-center justify-center gap-1.5 py-1.5 text-xs text-red-600 hover:bg-red-500/10 rounded-xl transition-colors"
                  >
                    <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Sign out</span>
                  </button>
                </div>
              ) : (
                <Link
                  to="/login"
                  state={{ from: location.pathname }}
                  onClick={() => setMobileOpen(false)}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold rounded-full text-white shadow-[0_8px_20px_-8px_rgba(17,70,184,0.85)] hover:brightness-110 transition-all"
                  style={{ background: 'linear-gradient(160deg, #5aa6f7 0%, #1146b8 100%)' }}
                >
                  <LogIn className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Sign in or sign up</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
