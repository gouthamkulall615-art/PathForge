import { useEffect, useRef, useState } from 'react'
import { StickyNote, Check } from 'lucide-react'
import { useProgress } from '../contexts/ProgressContext'

const MAX_NOTE_LENGTH = 2000

/**
 * Plain-text debounced auto-saving note editor scoped to a single `topicId`.
 */
export default function TopicNoteEditor({ topicId, compact = false }) {
  const { topicNotes, setTopicNote } = useProgress()
  const storedNote = topicNotes[topicId] || ''
  const [draft, setDraft] = useState(storedNote)
  const [status, setStatus] = useState('idle') // 'idle' | 'saving' | 'saved'
  const timerRef = useRef(null)
  const lastTopicIdRef = useRef(topicId)

  // Keep draft synced when switching between topics inside NodePanel
  useEffect(() => {
    if (lastTopicIdRef.current !== topicId) {
      lastTopicIdRef.current = topicId
      if (timerRef.current) clearTimeout(timerRef.current)
      setDraft(storedNote)
      setStatus('idle')
    }
  }, [topicId, storedNote])

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  const handleChange = (e) => {
    const nextValue = e.target.value.slice(0, MAX_NOTE_LENGTH)
    setDraft(nextValue)
    setStatus('saving')

    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      setTopicNote(topicId, nextValue)
      setStatus('saved')
    }, 550)
  }

  const handleBlur = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
      setTopicNote(topicId, draft)
      setStatus('saved')
    }
  }

  return (
    <div
      className={`rounded-2xl border border-[#cfe2fb]/80 bg-[#f5f7fa]/85 ${
        compact ? 'p-3 space-y-2' : 'p-3.5 space-y-2'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={`note-${topicId}`}
          className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0a2a72]"
        >
          <StickyNote className="h-3.5 w-3.5 text-[#1146b8]" strokeWidth={1.75} aria-hidden="true" />
          <span>Personal note</span>
        </label>

        <div className="flex items-center gap-2 text-[10px] font-medium tabular-nums text-[#6a80a8]">
          {status === 'saving' && <span className="text-[#1146b8]">Saving...</span>}
          {status === 'saved' && (
            <span className="inline-flex items-center gap-0.5 text-[#1146b8]">
              <Check className="h-3 w-3" strokeWidth={2.2} />
              Saved
            </span>
          )}
          <span>
            {draft.length}/{MAX_NOTE_LENGTH}
          </span>
        </div>
      </div>

      <textarea
        id={`note-${topicId}`}
        value={draft}
        onChange={handleChange}
        onBlur={handleBlur}
        rows={compact ? 2 : 3}
        placeholder="Jot down key takeaways, tricky concepts, or snippets to revisit..."
        className="w-full resize-y rounded-xl border border-[#cfe2fb] bg-white px-3 py-2 text-xs text-[#0a2a72] placeholder:text-[#7c91b8] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#1d6fe0]/50 focus:border-[#5aa6f7]"
      />
    </div>
  )
}
