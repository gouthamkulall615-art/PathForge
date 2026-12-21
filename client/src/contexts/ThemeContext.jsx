import { createContext, useContext, useEffect } from 'react'

const ThemeContext = createContext()

const NOOP_TOGGLE = () => {}

export function ThemeProvider({ children }) {
  // Single sky-light theme across the landing page, /app catalog, and course routes.
  useEffect(() => {
    document.documentElement.classList.remove('dark')
    try {
      localStorage.setItem('theme', 'light')
    } catch {
      // Ignore storage access errors
    }
  }, [])

  return (
    <ThemeContext.Provider value={{ theme: 'light', toggleTheme: NOOP_TOGGLE }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }
  return context
}
