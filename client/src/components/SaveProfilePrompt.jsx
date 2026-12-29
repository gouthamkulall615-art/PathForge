import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { GoogleLogin } from '@react-oauth/google'
import { Cloud, X, ShieldCheck, WifiOff } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'

export default function SaveProfilePrompt({ isOpen, onClose }) {
  const { user, login, isGoogleConfigured, showToast } = useAuth()
  const dialogRef = useRef(null)
  const previousFocusRef = useRef(null)

  const isOffline = typeof navigator !== 'undefined' && !navigator.onLine

  // Auto-close once signed in
  useEffect(() => {
    if (isOpen && user?.id) {
      onClose()
    }
  }, [isOpen, user?.id, onClose])

  // Escape key, body scroll lock, focus trap, and focus restore
  useEffect(() => {
    if (!isOpen) return undefined
    previousFocusRef.current = document.activeElement
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const focusTimer = setTimeout(() => {
      const first = dialogRef.current?.querySelector(
        'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
      )
      first?.focus()
    }, 20)

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
        return
      }
      if (e.key === 'Tab') {
        const focusable = dialogRef.current?.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
        if (!focusable || focusable.length === 0) return
        const firstEl = focusable[0]
        const lastEl = focusable[focusable.length - 1]
        if (e.shiftKey) {
          if (document.activeElement === firstEl || !dialogRef.current?.contains(document.activeElement)) {
            e.preventDefault()
            lastEl.focus()
          }
        } else if (document.activeElement === lastEl || !dialogRef.current?.contains(document.activeElement)) {
          e.preventDefault()
          firstEl.focus()
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      clearTimeout(focusTimer)
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', handleKeyDown)
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus()
      }
    }
  }, [isOpen, onClose])

  if (!isOpen || user?.id) return null

  const handleSuccess = async (credentialResponse) => {
    try {
      await login(credentialResponse)
      onClose()
    } catch {
      // AuthContext handles error toast
    }
  }

  const handleError = () => {
    showToast('Sign-in cancelled or popup closed. Your path stays saved on this device.', 'info')
  }

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4"
      role="presentation"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#0a2a72]/35 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal card */}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="save-profile-title"
        aria-describedby="save-profile-desc"
        className="relative z-10 w-full max-w-md rounded-3xl border border-[#cfe2fb] bg-white/95 backdrop-blur-xl p-6 sm:p-8 shadow-[0_28px_80px_-24px_rgba(10,42,114,0.55)] text-[#0a2a72]"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close save profile prompt"
          className="absolute top-4 right-4 p-1.5 rounded-full text-[#4a6490] hover:text-[#0a2a72] hover:bg-[#e3efff] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d6fe0]"
        >
          <X className="h-4 w-4" strokeWidth={2} />
        </button>

        <div className="flex flex-col items-center text-center">
          <div
            className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-[0_10px_24px_-8px_rgba(17,70,184,0.8)]"
            style={{ background: 'linear-gradient(160deg, #5aa6f7 0%, #1146b8 100%)' }}
          >
            <Cloud className="h-6 w-6" strokeWidth={1.85} aria-hidden="true" />
          </div>

          <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#e3efff] text-[#1146b8] text-[11px] font-semibold tracking-[0.02em] mb-3">
            Your path is ready
          </span>

          <h2
            id="save-profile-title"
            className="font-display text-xl sm:text-2xl font-bold text-[#0a2a72] tracking-tight"
          >
            Save your personalized path?
          </h2>

          <p
            id="save-profile-desc"
            className="mt-2 text-xs sm:text-sm text-[#35507f] leading-relaxed max-w-sm"
          >
            Sign in with Google to back up your quiz profile and keep your topic progress synced between your phone and laptop.
          </p>
        </div>

        <div className="mt-6">
          {isOffline ? (
            <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-800 flex items-center gap-2">
              <WifiOff className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>You&apos;re offline right now. Your path is safely stored on this device.</span>
            </div>
          ) : isGoogleConfigured ? (
            <div className="flex items-center justify-center py-1 min-h-[46px]">
              <GoogleLogin
                onSuccess={handleSuccess}
                onError={handleError}
                theme="outline"
                shape="pill"
                size="large"
                text="continue_with"
                width="280"
              />
            </div>
          ) : (
            <Link
              to="/login?next=/my-path"
              className="w-full inline-flex items-center justify-center px-5 py-2.5 rounded-full text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgba(17,70,184,0.9)] transition hover:brightness-110"
              style={{ background: 'linear-gradient(160deg, #3b8ff2 0%, #1146b8 100%)' }}
            >
              Sign in to save
            </Link>
          )}
        </div>

        <div className="mt-4 flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 px-4 rounded-full border border-[#cfe2fb] bg-white hover:bg-[#f0f6ff] hover:border-[#5aa6f7] text-xs font-semibold text-[#35507f] hover:text-[#0a2a72] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d6fe0]"
          >
            Continue as guest (saved on this device)
          </button>

          <div className="flex items-center gap-1.5 text-[11px] text-[#4a6490]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#1146b8]" strokeWidth={1.75} />
            <span>Completely optional · you can sign in anytime</span>
          </div>
        </div>
      </div>
    </div>
  )
}
