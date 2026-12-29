import { Component } from 'react'
import { AlertTriangle, RotateCcw, Home } from 'lucide-react'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, info) {
    console.error('[ErrorBoundary] Uncaught render error:', error, info)
  }

  handleReload = () => {
    window.location.reload()
  }

  handleHome = () => {
    this.setState({ hasError: false, error: null })
    window.location.href = '/'
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children
    }

    return (
      <div className="min-h-screen flex items-center justify-center px-6 py-12 bg-gradient-to-b from-[#e3efff] via-[#f5f7fa] to-[#f5f7fa] text-[#0a2a72]">
        <div className="w-full max-w-md rounded-3xl border border-[#cfe2fb] bg-white/85 backdrop-blur-md p-7 shadow-[0_18px_40px_-26px_rgba(17,70,184,0.45)] text-center">
          <div
            className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-[0_8px_20px_-8px_rgba(17,70,184,0.8)]"
            style={{ background: 'linear-gradient(160deg, #5aa6f7 0%, #1146b8 100%)' }}
          >
            <AlertTriangle className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <h1 className="font-display text-xl font-bold text-[#0a2a72] mb-2">
            Something went wrong
          </h1>
          <p className="text-sm text-[#4a6490] leading-relaxed mb-6">
            An unexpected display error occurred. Reload the page or return home — your saved progress is safe.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={this.handleReload}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgba(17,70,184,0.9)] transition hover:brightness-110"
              style={{ background: 'linear-gradient(160deg, #3b8ff2 0%, #1146b8 100%)' }}
            >
              <RotateCcw className="h-4 w-4" strokeWidth={2} />
              Reload page
            </button>
            <button
              type="button"
              onClick={this.handleHome}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full border border-[#cfe2fb] bg-white hover:border-[#5aa6f7] text-sm font-semibold text-[#0a2a72] transition-colors"
            >
              <Home className="h-4 w-4 text-[#1146b8]" strokeWidth={2} />
              Go home
            </button>
          </div>
        </div>
      </div>
    )
  }
}
