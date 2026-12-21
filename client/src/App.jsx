import { useEffect, useMemo, lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useParams } from 'react-router-dom'
import { ThemeProvider } from './contexts/ThemeContext'
import { AuthProvider } from './contexts/AuthContext'
import { ProgressProvider } from './contexts/ProgressContext'
import { ProfileProvider, useProfile } from './contexts/ProfileContext'
import Navbar from './components/Navbar'
import RoadmapView from './components/RoadmapView'
import OnboardingQuiz from './components/onboarding/OnboardingQuiz'
import MyPath from './components/MyPath'
import LoginPage from './pages/LoginPage'
import { FIELDS } from './data/fields'

const Landing = lazy(() => import('./pages/Landing'))

function SkyShell({ activeSection, children }) {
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
      <Navbar activeSection={activeSection} />
      <main className="px-4 sm:px-6 max-w-6xl mx-auto py-6 sm:py-8">
        {children}
      </main>
      <footer className="mt-16 border-t border-[#cfe2fb]/80 bg-white/60 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#4a6490]">
          <p>© {new Date().getFullYear()} PathForge. Structured engineering roadmaps.</p>
          <p className="font-semibold text-[#1146b8] tabular-nums">
            All linked resources are freely accessible.
          </p>
        </div>
      </footer>
    </div>
  )
}

function TrackPage() {
  const { fieldId } = useParams()
  const navigate = useNavigate()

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
    <SkyShell activeSection="tracks">
      <RoadmapView
        field={selectedField}
        onBack={() => navigate('/#tracks')}
      />
    </SkyShell>
  )
}

function MyPathPage() {
  const navigate = useNavigate()

  return (
    <SkyShell activeSection="mypath">
      <MyPath
        onRetakeQuiz={() => navigate('/quiz')}
        onViewStandardRoadmap={(fieldId) => navigate(`/tracks/${fieldId}`)}
      />
    </SkyShell>
  )
}

function QuizPage() {
  const navigate = useNavigate()
  const { saveQuizAnswers } = useProfile()

  const handleQuizComplete = async (answers) => {
    await saveQuizAnswers(answers)
    navigate('/my-path')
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
    <SkyShell activeSection="quiz">
      <OnboardingQuiz
        onComplete={handleQuizComplete}
        onSkip={handleQuizSkip}
      />
    </SkyShell>
  )
}

const App = () => {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <ProgressProvider>
            <ProfileProvider>
              <Routes>
                <Route
                  path="/"
                  element={
                    <Suspense
                      fallback={
                        <div
                          role="status"
                          aria-label="Loading PathForge"
                          className="min-h-screen bg-gradient-to-b from-[#e3efff] via-[#f5f7fa] to-[#f5f7fa] flex items-center justify-center"
                        >
                          <img
                            src="/favicon.png"
                            alt="PathForge"
                            className="h-12 w-12 rounded-2xl object-cover shadow-[0_12px_30px_-10px_rgba(17,70,184,0.45)]"
                          />
                        </div>
                      }
                    >
                      <Landing />
                    </Suspense>
                  }
                />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/signup" element={<LoginPage />} />
                <Route path="/tracks" element={<Navigate to="/#tracks" replace />} />
                <Route path="/tracks/:fieldId" element={<TrackPage />} />
                <Route path="/my-path" element={<MyPathPage />} />
                <Route path="/quiz" element={<QuizPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </ProfileProvider>
          </ProgressProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  )
}

export default App
