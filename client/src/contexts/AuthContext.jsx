import { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { googleLogout } from '@react-oauth/google'
import {
  setActiveUser,
  setSyncErrorHandler,
  mergeGuestProgressIntoUser,
} from '../lib/progressStorage'
import { apiFetch, setUnauthorizedHandler } from '../lib/apiClient'
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react'

const AUTH_STORAGE_KEY = 'pathforge:auth:v1'

const AuthContext = createContext(null)

/**
 * Loads and validates stored session metadata from localStorage.
 * Only keeps the PathForge server-issued session token (30-day JWT), never raw Google tokens.
 */
function loadStoredAuth() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null
    }

    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY)
    if (!raw) return null

    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null

    const { user, expiresAt, sessionToken } = parsed
    if (!user || typeof user !== 'object' || !user.id) return null

    // Clean up legacy sessions that only cached the raw 1-hour Google ID token
    if (!sessionToken && parsed.token) {
      window.localStorage.removeItem(AUTH_STORAGE_KEY)
      return null
    }

    if (typeof expiresAt === 'number' && expiresAt <= Date.now()) {
      window.localStorage.removeItem(AUTH_STORAGE_KEY)
      return null
    }

    return { user, expiresAt: expiresAt || null, sessionToken: sessionToken || null }
  } catch (err) {
    console.warn('[AuthContext] Failed to load stored auth from localStorage:', err)
    return null
  }
}

function persistStoredAuth(authPayload) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(authPayload))
    }
  } catch (storageErr) {
    console.warn('[AuthContext] Could not persist auth session to localStorage:', storageErr)
  }
}

function clearStoredAuth() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(AUTH_STORAGE_KEY)
    }
  } catch (err) {
    console.warn('[AuthContext] Error removing auth storage:', err)
  }
}

export function AuthProvider({ children }) {
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID
  const isGoogleConfigured = Boolean(googleClientId && googleClientId.trim().length > 0)

  const initialAuth = useMemo(() => loadStoredAuth(), [])

  const [user, setUser] = useState(() => {
    if (initialAuth?.user?.id) {
      setActiveUser(initialAuth.user.id, initialAuth.sessionToken)
      return initialAuth.user
    }
    setActiveUser(null, null)
    return null
  })

  const [expiresAt, setExpiresAt] = useState(() => initialAuth?.expiresAt || null)
  const [isLoading, setIsLoading] = useState(false)
  const [toast, setToast] = useState(null)
  const lastSyncErrorToastRef = useRef(0)

  const showToast = useCallback((message, type = 'info') => {
    setToast({ id: Date.now(), message, type })
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => {
      setToast(null)
    }, 4000)
    return () => clearTimeout(timer)
  }, [toast])

  const logout = useCallback(
    (reason) => {
      clearStoredAuth()
      setUser(null)
      setExpiresAt(null)
      setActiveUser(null, null)

      // Clear server-side HttpOnly session cookie (best-effort)
      apiFetch('/api/auth/logout', { method: 'POST', skipAuthHandler: true }).catch(() => {
        // Ignore network errors on logout
      })

      try {
        googleLogout()
      } catch {
        // Ignore Google logout cleanup errors
      }

      if (reason === 'expired') {
        showToast('Your session has expired. Please sign in again.', 'info')
      } else {
        showToast('Signed out of PathForge.', 'info')
      }
    },
    [showToast]
  )

  // Wire global API 401 and sync-error handlers once
  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout('expired')
    })

    setSyncErrorHandler((err) => {
      const now = Date.now()
      // Throttle sync error toasts so rapid edits don't flood the UI
      if (now - lastSyncErrorToastRef.current < 15000) return
      lastSyncErrorToastRef.current = now

      if (err?.code === 'DB_UNAVAILABLE' || err?.status === 503) {
        showToast('Cloud sync is temporarily unavailable. Changes are saved locally.', 'info')
      } else {
        showToast('Could not reach cloud sync. Changes are saved locally.', 'info')
      }
    })

    return () => {
      setUnauthorizedHandler(null)
      setSyncErrorHandler(null)
    }
  }, [logout, showToast])

  // Silently verify & refresh session metadata against the server on boot
  useEffect(() => {
    const stored = loadStoredAuth()
    if (!stored?.user?.id) return

    let cancelled = false
    apiFetch('/api/auth/me')
      .then((res) => {
        if (cancelled || !res?.user?.id) return
        const nextExpiresAt = res.expiresAt || stored.expiresAt
        setActiveUser(res.user.id, stored.sessionToken)
        setUser(res.user)
        setExpiresAt(nextExpiresAt)
        persistStoredAuth({
          user: res.user,
          sessionToken: stored.sessionToken,
          expiresAt: nextExpiresAt,
          updatedAt: new Date().toISOString(),
        })
      })
      .catch(() => {
        // 401 is handled by setUnauthorizedHandler; offline/503 keeps cached session intact
      })

    return () => {
      cancelled = true
    }
  }, [])

  // Exchange the Google ID token once with our Express backend for a 30-day session JWT cookie
  const login = useCallback(
    async (credentialResponse) => {
      setIsLoading(true)
      try {
        if (!credentialResponse?.credential) {
          throw new Error('No credential received from Google.')
        }

        if (typeof navigator !== 'undefined' && !navigator.onLine) {
          throw new Error('You appear to be offline. Please check your internet connection.')
        }

        const res = await apiFetch('/api/auth/google', {
          method: 'POST',
          skipAuthHandler: true,
          body: JSON.stringify({ credential: credentialResponse.credential }),
        })

        const serverUser = res?.user
        const sessionToken = res?.sessionToken || null
        const tokenExpiresAt = res?.expiresAt || Date.now() + 30 * 24 * 60 * 60 * 1000

        if (!serverUser?.id) {
          throw new Error('Invalid authentication response from server.')
        }

        const userProfile = {
          id: serverUser.id,
          name: serverUser.name || 'Engineer',
          email: serverUser.email || '',
          picture: serverUser.picture || '',
        }

        persistStoredAuth({
          user: userProfile,
          sessionToken,
          expiresAt: tokenExpiresAt,
          updatedAt: new Date().toISOString(),
        })

        setActiveUser(userProfile.id, sessionToken)

        const mergeResult = await mergeGuestProgressIntoUser(userProfile.id)

        setUser(userProfile)
        setExpiresAt(tokenExpiresAt)

        if (mergeResult.merged) {
          showToast(
            `Welcome, ${userProfile.name}! Your local progress has been synced to your account.`,
            'success'
          )
        } else {
          showToast(`Welcome, ${userProfile.name}!`, 'success')
        }

        return userProfile
      } catch (err) {
        console.error('[AuthContext] Login error:', err)
        const message =
          err?.code === 'DB_UNAVAILABLE'
            ? 'Database is offline on the server. Please try again shortly.'
            : err?.name === 'TypeError'
              ? 'Could not reach the PathForge server. Make sure the backend is running.'
              : err?.message || 'Google sign-in failed. Please try again.'
        showToast(message, 'error')
        throw err
      } finally {
        setIsLoading(false)
      }
    },
    [showToast]
  )

  // Auto-logout when the 30-day PathForge session expires (capped to avoid setTimeout 32-bit overflow)
  useEffect(() => {
    if (!user || !expiresAt) return

    const MAX_TIMEOUT_MS = 2147483647
    const remaining = expiresAt - Date.now()
    const delay = Math.max(0, Math.min(remaining, MAX_TIMEOUT_MS))

    const timer = setTimeout(() => {
      if (Date.now() >= expiresAt) {
        logout('expired')
      }
    }, delay)

    return () => clearTimeout(timer)
  }, [user, expiresAt, logout])

  // Multi-tab synchronization: listen to the "storage" event on window
  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === AUTH_STORAGE_KEY) {
        const stored = loadStoredAuth()
        if (stored?.user?.id) {
          setActiveUser(stored.user.id, stored.sessionToken)
          setUser(stored.user)
          setExpiresAt(stored.expiresAt)
        } else {
          setActiveUser(null, null)
          setUser(null)
          setExpiresAt(null)
        }
      }
    }

    window.addEventListener('storage', handleStorageChange)
    return () => window.removeEventListener('storage', handleStorageChange)
  }, [])

  const value = useMemo(
    () => ({
      user,
      isLoading,
      isGoogleConfigured,
      login,
      logout,
      showToast,
    }),
    [user, isLoading, isGoogleConfigured, login, logout, showToast]
  )

  return (
    <AuthContext.Provider value={value}>
      {children}

      {/* Floating Accessible Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-sm w-full animate-in fade-in slide-in-from-bottom-2 duration-200"
        >
          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-white dark:bg-[#11141c] border border-black/[0.08] dark:border-white/[0.08] shadow-lg text-xs">
            <div className="flex-shrink-0 mt-0.5">
              {toast.type === 'success' && (
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              )}
              {toast.type === 'error' && (
                <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
              )}
              {toast.type === 'info' && (
                <Info className="h-4 w-4 text-[#0A66C2]" />
              )}
            </div>

            <div className="flex-1 text-[#111827] dark:text-[#eef0f5] leading-relaxed">
              {toast.message}
            </div>

            <button
              onClick={() => setToast(null)}
              className="p-0.5 text-[#6b7487] dark:text-[#7a8296] hover:text-[#111827] dark:hover:text-[#eef0f5] rounded"
              aria-label="Close notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
