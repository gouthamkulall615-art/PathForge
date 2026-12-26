import { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { loadProgress, saveProgress, resetRemoteProgress } from '../lib/progressStorage'
import { getTopicId } from '../lib/topicId'
import { FIELDS } from '../data/fields'
import { useAuth } from './AuthContext'

const ProgressContext = createContext(null)

export function ProgressProvider({ children }) {
  const { user } = useAuth()
  const [completed, setCompleted] = useState(() => new Set())
  const [topicCompletedAt, setTopicCompletedAt] = useState(() => ({}))
  const [lastVisitedFieldId, setLastVisitedFieldId] = useState(null)
  const [isLoaded, setIsLoaded] = useState(false)

  const completedRef = useRef(completed)
  const timestampsRef = useRef(topicCompletedAt)
  const lastVisitedRef = useRef(lastVisitedFieldId)

  useEffect(() => {
    completedRef.current = completed
  }, [completed])

  useEffect(() => {
    timestampsRef.current = topicCompletedAt
  }, [topicCompletedAt])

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
        const nextTs = data.topicCompletedAt && typeof data.topicCompletedAt === 'object'
          ? { ...data.topicCompletedAt }
          : {}
        const nextField = data.lastVisitedFieldId || null
        completedRef.current = nextSet
        timestampsRef.current = nextTs
        lastVisitedRef.current = nextField
        setCompleted(nextSet)
        setTopicCompletedAt(nextTs)
        setLastVisitedFieldId(nextField)
        setIsLoaded(true)
      }
    })

    return () => {
      mounted = false
    }
  }, [user?.id])

  const persist = useCallback(
    (newCompletedSet, newTimestamps, newLastVisited, options) => {
      const currentUid = user?.id || 'guest'
      saveProgress(
        {
          completedTopicIds: Array.from(newCompletedSet),
          topicCompletedAt: newTimestamps,
          lastVisitedFieldId: newLastVisited,
        },
        currentUid,
        options
      )
    },
    [user?.id]
  )

  const toggleTopic = useCallback(
    (topicId) => {
      if (!topicId) return
      const next = new Set(completedRef.current)
      const nextTs = { ...timestampsRef.current }

      if (next.has(topicId)) {
        next.delete(topicId)
        delete nextTs[topicId]
      } else {
        next.add(topicId)
        nextTs[topicId] = new Date().toISOString()
      }

      completedRef.current = next
      timestampsRef.current = nextTs
      setCompleted(next)
      setTopicCompletedAt(nextTs)
      persist(next, nextTs, lastVisitedRef.current)
    },
    [persist]
  )

  const setLastVisited = useCallback(
    (fieldId) => {
      if (!fieldId || lastVisitedRef.current === fieldId) return
      lastVisitedRef.current = fieldId
      setLastVisitedFieldId(fieldId)
      persist(completedRef.current, timestampsRef.current, fieldId)
    },
    [persist]
  )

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
      const nextTs = { ...timestampsRef.current }
      for (const id of fieldTopicIds) {
        next.delete(id)
        delete nextTs[id]
      }
      completedRef.current = next
      timestampsRef.current = nextTs
      setCompleted(next)
      setTopicCompletedAt(nextTs)

      const currentUid = user?.id || 'guest'
      persist(next, nextTs, lastVisitedRef.current, { skipRemote: true })
      resetRemoteProgress(fieldId, currentUid)
    },
    [user?.id, persist]
  )

  const resetAll = useCallback(() => {
    const next = new Set()
    const nextTs = {}
    completedRef.current = next
    timestampsRef.current = nextTs
    lastVisitedRef.current = null
    setCompleted(next)
    setTopicCompletedAt(nextTs)
    setLastVisitedFieldId(null)

    const currentUid = user?.id || 'guest'
    persist(next, nextTs, null, { skipRemote: true })
    resetRemoteProgress(null, currentUid)
  }, [user?.id, persist])

  const value = useMemo(
    () => ({
      completed,
      topicCompletedAt,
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
      topicCompletedAt,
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
