import { useEffect, useMemo, useState, lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ThemeProvider } from './contexts/ThemeContext'
import { AuthProvider } from './contexts/AuthContext'
import { ProgressProvider } from './contexts/ProgressContext'
import { ProfileProvider, useProfile } from './contexts/ProfileContext'
import { UiPrefsProvider } from './contexts/UiPrefsContext'
import Navbar from './components/Navbar'
import SearchPalette from './components/SearchPalette'
import RoadmapView from './components/RoadmapView'
import OnboardingQuiz from './components/onboarding/OnboardingQuiz'
import MyPath from './components/MyPath'
import LoginPage from './pages/LoginPage'
import ProfilePage from './pages/ProfilePage'
import ErrorBoundary from './components/ErrorBoundary'
import { FIELDS } from './data/fields'

const Landing = lazy(() => import('./pages/Landing'))

function SkyShell({ activeSection, onOpenSearch, children }) {
  return (
    <div className="relative isolate min-h-screen overflow-x-clip text-[#0a2a72]">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 bg-gradient-to-b from-[#e3efff] via-[#f5f7fa] to-[#f5f7fa]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-1/2 top-0 -z-10 h-[55vmin] w-[120vmin] -translate-x-1/2 rounded-full"
        style={{
          background:
            'radial-gradient(closest-side, rgba(90,166,247,0.28), rgba(90,166,247,0) 70%)',
        }}
      />
      <Navbar activeSection={activeSection} onOpenSearch={onOpenSearch} />
      <main className="px-4 sm:px-6 max-w-6xl mx-auto py-6 sm:py-8">
        {children}
      </main>
      <footer className="mt-16 border-t border-[#cfe2fb]/80 bg-white/60 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#4a6490]">
          <p>© {new Date().getFullYear()} PathForge. Structured engineering roadmaps.</p>
          <p className="font-semibold text-[#1146b8] tabular-nums">
            Core roadmaps &amp; resources are free.
          </p>
        </div>
      </footer>
    </div>
  )
}

function HomeRoute() {
  const navigate = useNavigate()
  const { search } = useLocation()

  useEffect(() => {
    const params = new URLSearchParams(search)
    const trackId = params.get('track')
    if (!trackId) return

    if (!FIELDS.some((field) => field.id === trackId)) {
      navigate('/', { replace: true })
      return
    }

    const missing = params.get('missing')
    const query = new URLSearchParams()
    if (missing) query.set('missing', missing)
    const suffix = query.toString()
    navigate(`/tracks/${encodeURIComponent(trackId)}${suffix ? `?${suffix}` : ''}`, { replace: true })
  }, [navigate, search])

  return (
    <Suspense fallback={<div role="status" aria-label="Loading PathForge" className="min-h-screen bg-[#f5f7fa]" />}>
      <Landing />
    </Suspense>
  )
}

function TrackPage({ onOpenSearch }) {
  const { fieldId } = useParams()
  const navigate = useNavigate()
  const { search } = useLocation()

  const { missingSkills, searchQuery } = useMemo(() => {
    const params = new URLSearchParams(search)
    const missingRaw = params.get('missing') || ''
    return {
      missingSkills: missingRaw.split(',').map((skill) => skill.trim()).filter(Boolean),
      searchQuery: params.get('q') || '',
    }
  }, [search])

  const selectedField = useMemo(
    () => FIELDS.find((f) => f.id === fieldId) || null,
    [fieldId]
  )

  useEffect(() => {
    if (!selectedField) {
      navigate('/#tracks', { replace: true })
      return
    }
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [selectedField, navigate])

  if (!selectedField) return null

  return (
    <SkyShell activeSection="tracks" onOpenSearch={onOpenSearch}>
      <RoadmapView
        field={selectedField}
        searchQuery={searchQuery}
        missingSkills={missingSkills}
        onBack={() => navigate('/#tracks')}
      />
    </SkyShell>
  )
}

function MyPathPage({ onOpenSearch }) {
  const navigate = useNavigate()

  return (
    <SkyShell activeSection="mypath" onOpenSearch={onOpenSearch}>
      <MyPath
        onRetakeQuiz={() => navigate('/quiz')}
        onViewStandardRoadmap={(fieldId) => navigate(`/tracks/${fieldId}`)}
      />
    </SkyShell>
  )
}

function ProfileRoute({ onOpenSearch }) {
  return (
    <SkyShell activeSection="profile" onOpenSearch={onOpenSearch}>
      <ProfilePage />
    </SkyShell>
  )
}

function QuizPage({ onOpenSearch }) {
  const navigate = useNavigate()
  const { saveQuizAnswers } = useProfile()

  const handleQuizComplete = async (answers) => {
    await saveQuizAnswers(answers)
    navigate('/my-path', { state: { fromQuiz: true } })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleQuizSkip = () => {
    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        window.sessionStorage.setItem('pathforge:quiz_skipped', 'true')
      }
    } catch {
      // Ignore
    }
    navigate('/#tracks')
  }

  return (
    <SkyShell activeSection="quiz" onOpenSearch={onOpenSearch}>
      <OnboardingQuiz
        onComplete={handleQuizComplete}
        onSkip={handleQuizSkip}
      />
    </SkyShell>
  )
}

function NotFoundPage({ onOpenSearch }) {
  const navigate = useNavigate()
  return (
    <SkyShell activeSection="" onOpenSearch={onOpenSearch}>
      <div className="min-h-[55vh] flex items-center justify-center">
        <div className="max-w-md w-full rounded-3xl border border-[#cfe2fb] bg-white/80 backdrop-blur-md p-8 text-center shadow-[0_18px_40px_-26px_rgba(17,70,184,0.45)]">
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#1146b8] tabular-nums mb-2">
            Error 404
          </p>
          <h1 className="font-display text-2xl font-bold text-[#0a2a72] mb-2">
            Page not found
          </h1>
          <p className="text-sm text-[#4a6490] leading-relaxed mb-6">
            That link doesn&apos;t match a PathForge route. Jump back to the tracks or open search.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/#tracks')}
              className="px-5 py-2.5 rounded-full text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgba(17,70,184,0.9)] transition hover:brightness-110"
              style={{ background: 'linear-gradient(160deg, #3b8ff2 0%, #1146b8 100%)' }}
            >
              Explore tracks
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-5 py-2.5 rounded-full border border-[#cfe2fb] bg-white hover:border-[#5aa6f7] text-sm font-semibold text-[#0a2a72] transition-colors"
            >
              Home
            </button>
          </div>
        </div>
      </div>
    </SkyShell>
  )
}

function AppRoutes() {
  const [searchOpen, setSearchOpen] = useState(false)

  // Global Ctrl+K / Cmd+K shortcut across every route
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const openSearch = () => setSearchOpen(true)

  return (
    <>
      <Routes>
        <Route path="/" element={<HomeRoute />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<LoginPage />} />
        <Route path="/tracks" element={<Navigate to="/#tracks" replace />} />
        <Route path="/tracks/:fieldId" element={<TrackPage onOpenSearch={openSearch} />} />
        <Route path="/my-path" element={<MyPathPage onOpenSearch={openSearch} />} />
        <Route path="/profile" element={<ProfileRoute onOpenSearch={openSearch} />} />
        <Route path="/quiz" element={<QuizPage onOpenSearch={openSearch} />} />
        <Route path="*" element={<NotFoundPage onOpenSearch={openSearch} />} />
      </Routes>
      <SearchPalette isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  )
}

const App = () => {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <ThemeProvider>
          <AuthProvider>
            <ProgressProvider>
              <ProfileProvider>
                <UiPrefsProvider>
                  <AppRoutes />
                </UiPrefsProvider>
              </ProfileProvider>
            </ProgressProvider>
          </AuthProvider>
        </ThemeProvider>
      </BrowserRouter>
    </ErrorBoundary>
  )
}

export default App
