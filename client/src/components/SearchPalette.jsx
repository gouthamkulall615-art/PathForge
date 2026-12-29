import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Search,
  X,
  Layers,
  Hash,
  BookOpen,
  Video,
  Compass,
  ExternalLink,
  CheckCircle2,
  CornerDownLeft,
} from 'lucide-react'
import { FIELDS } from '../data/fields'
import { buildSearchIndex, querySearchIndex } from '../lib/searchIndex'
import { HighlightText } from '../lib/highlight'
import { useProgress } from '../contexts/ProgressContext'
import { useUiPrefs } from '../contexts/UiPrefsContext'
import FieldIcon from './FieldIcon'

const CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'track', label: 'Tracks' },
  { id: 'topic', label: 'Topics' },
  { id: 'phase', label: 'Phases' },
  { id: 'resource', label: 'Resources' },
]

function KindIcon({ item }) {
  if (item.kind === 'track') {
    return (
      <span
        className="w-8 h-8 rounded-xl flex items-center justify-center text-white shrink-0 shadow-[0_6px_14px_-6px_rgba(17,70,184,0.75)]"
        style={{ background: 'linear-gradient(160deg, #5aa6f7 0%, #1146b8 100%)' }}
      >
        <FieldIcon fieldId={item.fieldId} className="h-4 w-4" />
      </span>
    )
  }
  if (item.kind === 'phase') {
    return (
      <span className="w-8 h-8 rounded-xl flex items-center justify-center bg-[#e3efff] text-[#1146b8] shrink-0">
        <Layers className="h-4 w-4" strokeWidth={1.75} />
      </span>
    )
  }
  if (item.kind === 'topic') {
    return (
      <span className="w-8 h-8 rounded-xl flex items-center justify-center bg-[#f0f6ff] text-[#35507f] border border-[#cfe2fb]/80 shrink-0">
        <Hash className="h-4 w-4" strokeWidth={1.75} />
      </span>
    )
  }
  const Icon = item.resourceType === 'yt' ? Video : item.resourceType === 'overview' ? Compass : BookOpen
  return (
    <span className="w-8 h-8 rounded-xl flex items-center justify-center bg-[#f0f6ff] text-[#1146b8] border border-[#cfe2fb]/80 shrink-0">
      <Icon className="h-4 w-4" strokeWidth={1.75} />
    </span>
  )
}

export default function SearchPalette({ isOpen, onClose }) {
  const navigate = useNavigate()
  const { completed } = useProgress()
  const { langFilter, setLangFilter } = useUiPrefs()
  const inputRef = useRef(null)
  const listRef = useRef(null)
  const dialogRef = useRef(null)
  const previousFocusRef = useRef(null)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [activeIndex, setActiveIndex] = useState(0)

  const index = useMemo(() => buildSearchIndex(FIELDS), [])

  const results = useMemo(
    () => querySearchIndex(index, query, { category, preferredLang: langFilter, limit: 24 }),
    [index, query, category, langFilter]
  )

  const safeActiveIndex = results.length === 0 ? 0 : Math.min(activeIndex, results.length - 1)

  useEffect(() => {
    if (!isOpen) return undefined
    previousFocusRef.current = document.activeElement
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const timer = setTimeout(() => {
      inputRef.current?.focus()
    }, 10)
    return () => {
      clearTimeout(timer)
      document.body.style.overflow = prevOverflow
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus()
      }
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return
    const activeEl = listRef.current?.querySelector(`[data-result-index="${safeActiveIndex}"]`)
    if (activeEl) {
      activeEl.scrollIntoView({ block: 'nearest' })
    }
  }, [safeActiveIndex, isOpen])

  const handleSelect = (item) => {
    if (!item) return
    onClose()
    setQuery('')
    setCategory('all')
    setActiveIndex(0)

    if (item.kind === 'resource' && item.url) {
      window.open(item.url, '_blank', 'noopener,noreferrer')
      return
    }
    if (item.href) {
      navigate(item.href)
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((prev) => (results.length ? (prev + 1) % results.length : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((prev) => (results.length ? (prev - 1 + results.length) % results.length : 0))
    } else if (e.key === 'Tab') {
      const container = dialogRef.current
      if (!container) return
      const focusable = container.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
      if (!focusable.length) return
      const firstEl = focusable[0]
      const lastEl = focusable[focusable.length - 1]
      if (e.shiftKey) {
        if (document.activeElement === firstEl || !container.contains(document.activeElement)) {
          e.preventDefault()
          lastEl.focus()
        }
      } else if (document.activeElement === lastEl || !container.contains(document.activeElement)) {
        e.preventDefault()
        firstEl.focus()
      }
    } else if (e.key === 'Enter' && results[safeActiveIndex]) {
      e.preventDefault()
      handleSelect(results[safeActiveIndex])
    }
  }

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center px-4 pt-[12vh] sm:pt-[15vh]"
      role="dialog"
      aria-modal="true"
      aria-label="Search PathForge tracks, topics, and resources"
      onKeyDown={handleKeyDown}
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#0a2a72]/30 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Palette container */}
      <div
        ref={dialogRef}
        className="relative z-10 w-full max-w-2xl rounded-3xl border border-[#cfe2fb] bg-white/95 backdrop-blur-xl shadow-[0_28px_80px_-24px_rgba(10,42,114,0.55)] overflow-hidden"
      >
        {/* Search input bar */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-[#cfe2fb]/80">
          <Search className="h-5 w-5 text-[#1146b8] shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setActiveIndex(0)
            }}
            placeholder="Search tracks, phases, topics, or free resources..."
            aria-label="Search tracks, phases, topics, or free resources"
            className="flex-1 min-w-0 bg-transparent text-sm sm:text-base text-[#0a2a72] placeholder:text-[#6a80a8] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('')
                setActiveIndex(0)
                inputRef.current?.focus()
              }}
              aria-label="Clear search query"
              className="p-1.5 rounded-full text-[#4a6490] hover:text-[#0a2a72] hover:bg-[#e3efff] transition-colors"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="hidden sm:inline-flex items-center px-2 py-1 rounded-md border border-[#cfe2fb] bg-[#f5f7fa] text-[10px] font-semibold uppercase tracking-[0.04em] text-[#4a6490] hover:text-[#0a2a72]"
          >
            Esc
          </button>
        </div>

        {/* Category chips + global language preference */}
        <div className="flex items-center justify-between gap-2 px-5 py-2.5 border-b border-[#cfe2fb]/60 bg-[#f5f7fa]/70 overflow-x-auto scrollbar-none">
          <div className="flex items-center gap-1.5">
            {CATEGORIES.map((cat) => {
              const active = category === cat.id
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setCategory(cat.id)
                    setActiveIndex(0)
                    inputRef.current?.focus()
                  }}
                  className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#1146b8] text-white'
                      : 'text-[#35507f] hover:text-[#0a2a72] hover:bg-[#e3efff]'
                  }`}
                >
                  {cat.label}
                </button>
              )
            })}
          </div>

          <div
            role="group"
            aria-label="Global resource language preference"
            className="inline-flex rounded-full border border-[#cfe2fb] p-0.5 text-[10px] font-semibold tabular-nums bg-white shrink-0"
          >
            {[
              { id: 'all', label: 'All' },
              { id: 'en', label: 'EN' },
              { id: 'hi', label: 'HI' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setLangFilter(opt.id)}
                aria-pressed={langFilter === opt.id}
                className={`px-2 py-0.5 rounded-full transition-colors ${
                  langFilter === opt.id
                    ? 'bg-[#1146b8] text-white'
                    : 'text-[#4a6490] hover:text-[#0a2a72]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Results */}
        <div
          ref={listRef}
          role="listbox"
          aria-label="Search results"
          className="max-h-[55vh] overflow-y-auto p-2.5 space-y-1"
        >
          {results.length === 0 ? (
            <div className="py-12 px-4 text-center">
              <p className="font-display text-sm font-semibold text-[#0a2a72]">
                No matches for &ldquo;{query}&rdquo;
              </p>
              <p className="text-xs text-[#4a6490] mt-1">
                Try searching for a track like React, SQL, Docker, or a language tag like Hindi.
              </p>
            </div>
          ) : (
            results.map((item, idx) => {
              const isActive = idx === safeActiveIndex
              const isDone = item.topicId && completed.has(item.topicId)
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={isActive}
                  data-result-index={idx}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => handleSelect(item)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl text-left transition-colors ${
                    isActive
                      ? 'bg-[#e3efff] text-[#0a2a72]'
                      : 'hover:bg-[#f5f7fa] text-[#0a2a72]'
                  }`}
                >
                  <KindIcon item={item} />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold truncate">
                        <HighlightText text={item.title} query={query} />
                      </span>
                      {isDone && (
                        <CheckCircle2
                          className="h-3.5 w-3.5 text-[#1146b8] shrink-0"
                          strokeWidth={2}
                          aria-label="Completed"
                        />
                      )}
                      {item.lang && (
                        <span className="px-1.5 py-0.5 rounded-md bg-white border border-[#cfe2fb] text-[10px] font-semibold uppercase tracking-[0.04em] text-[#1146b8] shrink-0">
                          {item.lang}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#4a6490] truncate mt-0.5">
                      <HighlightText text={item.subtitle} query={query} />
                    </p>
                  </div>

                  <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-medium text-[#4a6490] capitalize shrink-0">
                    <span>{item.kind}</span>
                    {item.kind === 'resource' ? (
                      <ExternalLink className="h-3.5 w-3.5 text-[#1146b8]" strokeWidth={1.75} />
                    ) : isActive ? (
                      <CornerDownLeft className="h-3.5 w-3.5 text-[#1146b8]" strokeWidth={1.75} />
                    ) : null}
                  </span>
                </button>
              )
            })
          )}
        </div>

        {/* Footer keyboard hints */}
        <div className="flex items-center justify-between px-5 py-2.5 border-t border-[#cfe2fb]/60 bg-[#f5f7fa]/70 text-[11px] font-medium text-[#4a6490] tabular-nums">
          <div className="flex items-center gap-3">
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-white border border-[#cfe2fb] text-[#0a2a72]">↑↓</kbd>{' '}
              Navigate
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-white border border-[#cfe2fb] text-[#0a2a72]">Enter</kbd>{' '}
              Open
            </span>
          </div>
          <span>{results.length} {results.length === 1 ? 'result' : 'results'}</span>
        </div>
      </div>
    </div>
  )
}
