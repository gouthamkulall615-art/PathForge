import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react'
import { loadUiPrefs, saveUiPrefs } from '../lib/progressStorage'
import { useAuth } from './AuthContext'

const UiPrefsContext = createContext(null)

function getDefaultViewMode() {
  if (typeof window !== 'undefined') {
    return window.innerWidth < 640 ? 'list' : 'map'
  }
  return 'map'
}

export function UiPrefsProvider({ children }) {
  const { user } = useAuth()
  const [viewMode, setViewModeState] = useState(getDefaultViewMode)
  const [focusMode, setFocusModeState] = useState(true)
  const [langFilter, setLangFilterState] = useState('all')
  const [isLoaded, setIsLoaded] = useState(false)

  // Reload preferences whenever the signed-in user changes
  useEffect(() => {
    let mounted = true
    const uid = user?.id || 'guest'

    loadUiPrefs(uid).then((prefs) => {
      if (!mounted) return
      if (prefs?.viewMode === 'map' || prefs?.viewMode === 'list') {
        setViewModeState(prefs.viewMode)
      } else {
        setViewModeState(getDefaultViewMode())
      }
      if (typeof prefs?.focusMode === 'boolean') {
        setFocusModeState(prefs.focusMode)
      }
      setLangFilterState(
        prefs?.langFilter === 'en' || prefs?.langFilter === 'hi' ? prefs.langFilter : 'all'
      )
      setIsLoaded(true)
    })

    return () => {
      mounted = false
    }
  }, [user?.id])

  const setViewMode = useCallback(
    (mode) => {
      if (mode !== 'map' && mode !== 'list') return
      setViewModeState(mode)
      saveUiPrefs({ viewMode: mode }, user?.id || 'guest')
    },
    [user?.id]
  )

  const setFocusMode = useCallback(
    (next) => {
      setFocusModeState((prev) => {
        const resolved = typeof next === 'function' ? Boolean(next(prev)) : Boolean(next)
        saveUiPrefs({ focusMode: resolved }, user?.id || 'guest')
        return resolved
      })
    },
    [user?.id]
  )

  const setLangFilter = useCallback(
    (lang) => {
      const normalized = lang === 'en' || lang === 'hi' ? lang : 'all'
      setLangFilterState(normalized)
      saveUiPrefs({ langFilter: normalized }, user?.id || 'guest')
    },
    [user?.id]
  )

  const value = useMemo(
    () => ({
      viewMode,
      focusMode,
      langFilter,
      isLoaded,
      setViewMode,
      setFocusMode,
      setLangFilter,
    }),
    [viewMode, focusMode, langFilter, isLoaded, setViewMode, setFocusMode, setLangFilter]
  )

  return <UiPrefsContext.Provider value={value}>{children}</UiPrefsContext.Provider>
}

export function useUiPrefs() {
  const context = useContext(UiPrefsContext)
  if (!context) {
    throw new Error('useUiPrefs must be used within a UiPrefsProvider')
  }
  return context
}
