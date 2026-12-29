import { useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { GoogleLogin } from '@react-oauth/google'
import { ArrowLeft, ArrowRight, ShieldCheck, WifiOff, AlertCircle } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'

export default function LoginPage() {
  const { user, login, isGoogleConfigured, showToast } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const params = new URLSearchParams(location.search)
  const rawNext = params.get('next') || ''
  const safeNext = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : null
  const targetAfterAuth = safeNext || location.state?.from || '/#tracks'
  const isOffline = typeof navigator !== 'undefined' && !navigator.onLine

  // Once logged in (or if already logged in), send user straight to the 10 track cards (or previous track)
  useEffect(() => {
    if (user?.id) {
      navigate(targetAfterAuth, { replace: true })
    }
  }, [user?.id, navigate, targetAfterAuth])

  const handleSuccess = async (credentialResponse) => {
    try {
      await login(credentialResponse)
      navigate(targetAfterAuth, { replace: true })
    } catch {
      // AuthContext handles error toast
    }
  }

  const handleError = () => {
    showToast('Sign-in cancelled or popup closed.', 'error')
  }

  return (
    <div className="relative isolate min-h-screen overflow-hidden flex flex-col text-[#0a2a72]">
      {/* Sky wash & radial blue glow matching the landing page */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 bg-gradient-to-b from-[#e3efff] via-[#f5f7fa] to-[#f5f7fa]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-1/2 top-0 -z-10 h-[55vmin] w-[120vmin] -translate-x-1/2 rounded-full"
        style={{
          background:
            'radial-gradient(closest-side, rgba(90,166,247,0.32), rgba(90,166,247,0) 70%)',
        }}
      />

      {/* Top minimal header */}
      <header className="px-4 sm:px-6 pt-6">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 rounded-full py-1 pr-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d6fe0]"
          >
            <img
              src="/favicon.png"
              alt=""
              aria-hidden="true"
              className="w-9 h-9 rounded-full object-cover ring-1 ring-[#0a2a72]/15 shadow-[0_6px_16px_-6px_rgba(17,70,184,0.8)]"
            />
            <span className="font-display text-lg font-semibold text-[#0a2a72] tracking-tight">
              PathForge
            </span>
          </Link>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-full bg-white/80 hover:bg-white border border-[#cfe2fb] hover:border-[#5aa6f7] text-[#1146b8] shadow-[0_8px_20px_-14px_rgba(17,70,184,0.4)] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d6fe0]"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2} />
            Back to home
          </Link>
        </div>
      </header>

      {/* Centered auth card */}
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-3xl border border-[#cfe2fb] bg-white/80 backdrop-blur-xl p-7 sm:p-9 shadow-[0_24px_60px_-28px_rgba(17,70,184,0.5)]">
          <div className="flex flex-col items-center text-center">
            <img
              src="/favicon.png"
              alt="PathForge"
              className="w-14 h-14 rounded-2xl object-cover shadow-[0_12px_28px_-10px_rgba(17,70,184,0.65)] ring-1 ring-[#0a2a72]/10 mb-5"
            />

            <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#e3efff] text-[#1146b8] text-[11px] font-semibold tracking-[0.02em] mb-3">
              Free &amp; open source
            </span>

            <h1
              className="font-display text-2xl sm:text-3xl font-bold text-[#0a2a72] tracking-tight"
              style={{ letterSpacing: '-0.025em' }}
            >
              Sign in or sign up
            </h1>

            <p className="mt-2.5 text-sm text-[#35507f] leading-relaxed max-w-xs">
              Continue with Google to save your progress and pick from all 10 engineering roadmaps.
            </p>
          </div>

          <div className="mt-7">
            {isOffline ? (
              <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-800 flex items-center gap-2.5">
                <WifiOff className="h-4 w-4 flex-shrink-0" strokeWidth={1.75} />
                <span>You appear to be offline. Reconnect to sign in with Google.</span>
              </div>
            ) : !isGoogleConfigured ? (
              <div className="p-3.5 rounded-2xl bg-[#e3efff]/70 border border-[#cfe2fb] text-xs text-[#35507f] flex items-start gap-2.5">
                <AlertCircle className="h-4 w-4 text-[#1146b8] flex-shrink-0 mt-0.5" strokeWidth={1.75} />
                <span>
                  Google Sign-In is not configured yet (missing <code className="font-semibold text-[#0a2a72]">VITE_GOOGLE_CLIENT_ID</code>). You can still browse all 10 tracks below.
                </span>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-2 min-h-[48px]">
                <GoogleLogin
                  onSuccess={handleSuccess}
                  onError={handleError}
                  theme="outline"
                  shape="pill"
                  size="large"
                  text="continue_with"
                  width="300"
                />
              </div>
            )}
          </div>

          <p className="mt-4 text-center text-[11px] text-[#4a6490] leading-relaxed">
            New to PathForge? Continuing with Google automatically creates your account and keeps any guest progress.
          </p>

          <div className="mt-6 pt-5 border-t border-[#cfe2fb]/80 flex flex-col items-center gap-3">
            <Link
              to="/#tracks"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1146b8] hover:text-[#0a2a72] transition-colors"
            >
              Browse all 10 tracks first
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
            </Link>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#4a6490]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#1146b8]" strokeWidth={1.75} />
              <span>No passwords, no paywalls, progress synced</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
