import { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { loadProgress, saveProgress, resetRemoteProgress } from '../lib/progressStorage'
import { getTopicId } from '../lib/topicId'
import { FIELDS } from '../data/fields'
import { useAuth } from './AuthContext'

const ProgressContext = createContext(null)

export function ProgressProvider({ children }) {
  const { user } = useAuth()
  const [completed, setCompleted] = useState(() => new Set())
  const [lastVisitedFieldId, setLastVisitedFieldId] = useState(null)
  const [isLoaded, setIsLoaded] = useState(false)

  const completedRef = useRef(completed)
  const lastVisitedRef = useRef(lastVisitedFieldId)

  useEffect(() => {
    completedRef.current = completed
  }, [completed])

  useEffect(() => {
    lastVisitedRef.current = lastVisitedFieldId
  }, [lastVisitedFieldId])

  // Reload progress whenever the active user changes (login or logout)
  useEffect(() => {
    let mounted = true
    const currentUid = user?.id || 'guest'

    loadProgress(currentUid).then((data) => {
      if (mounted) {
        const nextSet = new Set(data.completedTopicIds || [])
        const nextField = data.lastVisitedFieldId || null
        completedRef.current = nextSet
        lastVisitedRef.current = nextField
        setCompleted(nextSet)
        setLastVisitedFieldId(nextField)
        setIsLoaded(true)
      }
    })

    return () => {
      mounted = false
    }
  }, [user?.id])

  // Helper to persist current state for the active user context
  const persist = useCallback(
    (newCompletedSet, newLastVisited) => {
      const currentUid = user?.id || 'guest'
      saveProgress(
        {
          completedTopicIds: Array.from(newCompletedSet),
          lastVisitedFieldId: newLastVisited,
        },
        currentUid
      )
    },
    [user?.id]
  )

  // Toggle a single topic by ID (kept pure outside setState updater for StrictMode)
  const toggleTopic = useCallback(
    (topicId) => {
      if (!topicId) return
      const next = new Set(completedRef.current)
      if (next.has(topicId)) {
        next.delete(topicId)
      } else {
        next.add(topicId)
      }
      completedRef.current = next
      setCompleted(next)
      persist(next, lastVisitedRef.current)
    },
    [persist]
  )

  // Set the most recently viewed or progressed field
  const setLastVisited = useCallback(
    (fieldId) => {
      if (!fieldId || lastVisitedRef.current === fieldId) return
      lastVisitedRef.current = fieldId
      setLastVisitedFieldId(fieldId)
      persist(completedRef.current, fieldId)
    },
    [persist]
  )

  // Calculate progress for a specific phase
  const getPhaseProgress = useCallback(
    (phase) => {
      if (!phase || !Array.isArray(phase.topics)) {
        return { done: 0, total: 0, percent: 0 }
      }
      const total = phase.topics.length
      if (total === 0) {
        return { done: 0, total: 0, percent: 0 }
      }
      let done = 0
      for (const topic of phase.topics) {
        const id = getTopicId(phase.id, topic.name)
        if (completed.has(id)) {
          done += 1
        }
      }
      const percent = Math.round((done / total) * 100)
      return { done, total, percent }
    },
    [completed]
  )

  // Calculate progress for an entire field
  const getFieldProgress = useCallback(
    (field) => {
      if (!field || !Array.isArray(field.phases)) {
        return { done: 0, total: 0, percent: 0 }
      }
      let total = 0
      let done = 0
      for (const phase of field.phases) {
        const res = getPhaseProgress(phase)
        total += res.total
        done += res.done
      }
      const percent = total > 0 ? Math.round((done / total) * 100) : 0
      return { done, total, percent }
    },
    [getPhaseProgress]
  )

  // Reset progress for a single field (local cache + server DELETE /api/progress?fieldId=)
  const resetField = useCallback(
    (fieldId) => {
      const field = FIELDS.find((f) => f.id === fieldId)
      if (!field || !Array.isArray(field.phases)) return

      const fieldTopicIds = new Set()
      for (const phase of field.phases) {
        for (const topic of phase.topics || []) {
          fieldTopicIds.add(getTopicId(phase.id, topic.name))
        }
      }

      const next = new Set(completedRef.current)
      for (const id of fieldTopicIds) {
        next.delete(id)
      }
      completedRef.current = next
      setCompleted(next)

      const currentUid = user?.id || 'guest'
      saveProgress(
        {
          completedTopicIds: Array.from(next),
          lastVisitedFieldId: lastVisitedRef.current,
        },
        currentUid,
        { skipRemote: true }
      )
      // Sync single-track reset with server using explicit field reset route
      resetRemoteProgress(fieldId, currentUid)
    },
    [user?.id]
  )

  // Reset all progress across all fields for active context
  const resetAll = useCallback(() => {
    const next = new Set()
    completedRef.current = next
    lastVisitedRef.current = null
    setCompleted(next)
    setLastVisitedFieldId(null)

    const currentUid = user?.id || 'guest'
    saveProgress(
      {
        completedTopicIds: [],
        lastVisitedFieldId: null,
      },
      currentUid,
      { skipRemote: true }
    )
    resetRemoteProgress(null, currentUid)
  }, [user?.id])

  const value = useMemo(
    () => ({
      completed,
      isLoaded,
      lastVisitedFieldId,
      toggleTopic,
      getPhaseProgress,
      getFieldProgress,
      resetField,
      resetAll,
      setLastVisited,
    }),
    [
      completed,
      isLoaded,
      lastVisitedFieldId,
      toggleTopic,
      getPhaseProgress,
      getFieldProgress,
      resetField,
      resetAll,
      setLastVisited,
    ]
  )

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>
}

export function useProgress() {
  const context = useContext(ProgressContext)
  if (!context) {
    throw new Error('useProgress must be used within a ProgressProvider')
  }
  return context
}
