import { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react'
import {
  loadProgress,
  saveProgress,
  resetRemoteProgress,
  sanitizeHttpUrl,
} from '../lib/progressStorage'
import { getTopicId } from '../lib/topicId'
import { FIELDS } from '../data/fields'
import { useAuth } from './AuthContext'

const ProgressContext = createContext(null)

export function ProgressProvider({ children }) {
  const { user } = useAuth()
  const [completed, setCompleted] = useState(() => new Set())
  const [topicCompletedAt, setTopicCompletedAt] = useState(() => ({}))
  const [topicNotes, setTopicNotes] = useState(() => ({}))
  const [bookmarkedUrls, setBookmarkedUrls] = useState(() => new Set())
  const [phaseProjects, setPhaseProjects] = useState(() => ({}))
  const [lastVisitedFieldId, setLastVisitedFieldId] = useState(null)
  const [isLoaded, setIsLoaded] = useState(false)

  const completedRef = useRef(completed)
  const timestampsRef = useRef(topicCompletedAt)
  const notesRef = useRef(topicNotes)
  const bookmarksRef = useRef(bookmarkedUrls)
  const projectsRef = useRef(phaseProjects)
  const lastVisitedRef = useRef(lastVisitedFieldId)

  useEffect(() => { completedRef.current = completed }, [completed])
  useEffect(() => { timestampsRef.current = topicCompletedAt }, [topicCompletedAt])
  useEffect(() => { notesRef.current = topicNotes }, [topicNotes])
  useEffect(() => { bookmarksRef.current = bookmarkedUrls }, [bookmarkedUrls])
  useEffect(() => { projectsRef.current = phaseProjects }, [phaseProjects])
  useEffect(() => { lastVisitedRef.current = lastVisitedFieldId }, [lastVisitedFieldId])

  useEffect(() => {
    let mounted = true
    const currentUid = user?.id || 'guest'

    loadProgress(currentUid).then((data) => {
      if (!mounted) return
      const nextSet = new Set(data.completedTopicIds || [])
      const nextTs = data.topicCompletedAt && typeof data.topicCompletedAt === 'object' ? { ...data.topicCompletedAt } : {}
      const nextNotes = data.topicNotes && typeof data.topicNotes === 'object' ? { ...data.topicNotes } : {}
      const nextBookmarks = new Set(data.bookmarkedResourceUrls || [])
      const nextProjects = data.phaseProjects && typeof data.phaseProjects === 'object' ? { ...data.phaseProjects } : {}
      const nextField = data.lastVisitedFieldId || null

      completedRef.current = nextSet
      timestampsRef.current = nextTs
      notesRef.current = nextNotes
      bookmarksRef.current = nextBookmarks
      projectsRef.current = nextProjects
      lastVisitedRef.current = nextField

      setCompleted(nextSet)
      setTopicCompletedAt(nextTs)
      setTopicNotes(nextNotes)
      setBookmarkedUrls(nextBookmarks)
      setPhaseProjects(nextProjects)
      setLastVisitedFieldId(nextField)
      setIsLoaded(true)
    })

    return () => {
      mounted = false
    }
  }, [user?.id])

  const persistSnapshot = useCallback(
    (overrides = {}, options) => {
      const currentUid = user?.id || 'guest'
      const payload = {
        completedTopicIds: Array.from(overrides.completed ?? completedRef.current),
        topicCompletedAt: overrides.topicCompletedAt ?? timestampsRef.current,
        topicNotes: overrides.topicNotes ?? notesRef.current,
        bookmarkedResourceUrls: Array.from(overrides.bookmarkedUrls ?? bookmarksRef.current),
        phaseProjects: overrides.phaseProjects ?? projectsRef.current,
        lastVisitedFieldId:
          overrides.lastVisitedFieldId !== undefined
            ? overrides.lastVisitedFieldId
            : lastVisitedRef.current,
      }
      saveProgress(payload, currentUid, options)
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
      persistSnapshot({ completed: next, topicCompletedAt: nextTs })
    },
    [persistSnapshot]
  )

  const setTopicNote = useCallback(
    (topicId, rawText) => {
      if (!topicId) return
      const trimmed = String(rawText ?? '').slice(0, 2000).trim()
      const current = notesRef.current[topicId] || ''
      if (current === trimmed) return

      const nextNotes = { ...notesRef.current }
      if (trimmed) {
        nextNotes[topicId] = trimmed
      } else {
        delete nextNotes[topicId]
      }

      notesRef.current = nextNotes
      setTopicNotes(nextNotes)
      persistSnapshot({ topicNotes: nextNotes })
    },
    [persistSnapshot]
  )

  const toggleBookmark = useCallback(
    (rawUrl) => {
      const url = sanitizeHttpUrl(rawUrl)
      if (!url) return
      const next = new Set(bookmarksRef.current)
      if (next.has(url)) {
        next.delete(url)
      } else {
        next.add(url)
      }
      bookmarksRef.current = next
      setBookmarkedUrls(next)
      persistSnapshot({ bookmarkedUrls: next })
    },
    [persistSnapshot]
  )

  const savePhaseProject = useCallback(
    (phaseId, projectData) => {
      if (!phaseId) return { ok: false, error: 'Missing phase ID.' }

      const rawRepo = String(projectData?.repoUrl || '').trim()
      const rawLive = String(projectData?.liveUrl || '').trim()
      const title = String(projectData?.title || '').trim().slice(0, 140)
      const note = String(projectData?.note || '').trim().slice(0, 600)

      const repoUrl = rawRepo ? sanitizeHttpUrl(rawRepo) : ''
      const liveUrl = rawLive ? sanitizeHttpUrl(rawLive) : ''

      if (rawRepo && !repoUrl) {
        return { ok: false, error: 'GitHub / repo URL must start with http:// or https://.' }
      }
      if (rawLive && !liveUrl) {
        return { ok: false, error: 'Live demo URL must start with http:// or https://.' }
      }
      if (!title && !repoUrl && !liveUrl && !note) {
        return { ok: false, error: 'Add a project title, repo link, demo link, or note.' }
      }

      const nextProjects = {
        ...projectsRef.current,
        [phaseId]: {
          title,
          repoUrl,
          liveUrl,
          note,
          updatedAt: new Date().toISOString(),
        },
      }
      projectsRef.current = nextProjects
      setPhaseProjects(nextProjects)
      persistSnapshot({ phaseProjects: nextProjects })
      return { ok: true }
    },
    [persistSnapshot]
  )

  const clearPhaseProject = useCallback(
    (phaseId) => {
      if (!phaseId || !projectsRef.current[phaseId]) return
      const nextProjects = { ...projectsRef.current }
      delete nextProjects[phaseId]
      projectsRef.current = nextProjects
      setPhaseProjects(nextProjects)
      persistSnapshot({ phaseProjects: nextProjects })
    },
    [persistSnapshot]
  )

  const setLastVisited = useCallback(
    (fieldId) => {
      if (!fieldId || lastVisitedRef.current === fieldId) return
      lastVisitedRef.current = fieldId
      setLastVisitedFieldId(fieldId)
      persistSnapshot({ lastVisitedFieldId: fieldId })
    },
    [persistSnapshot]
  )

  const getPhaseProgress = useCallback(
    (phase) => {
      if (!phase || !Array.isArray(phase.topics)) {
        return { done: 0, total: 0, percent: 0 }
      }
      const total = phase.topics.length
      if (total === 0) return { done: 0, total: 0, percent: 0 }
      let done = 0
      for (const topic of phase.topics) {
        if (completed.has(getTopicId(phase.id, topic.name))) {
          done += 1
        }
      }
      return { done, total, percent: Math.round((done / total) * 100) }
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
      return { done, total, percent: total > 0 ? Math.round((done / total) * 100) : 0 }
    },
    [getPhaseProgress]
  )

  const resetField = useCallback(
    (fieldId) => {
      const field = FIELDS.find((f) => f.id === fieldId)
      if (!field || !Array.isArray(field.phases)) return

      const fieldPhaseIds = new Set()
      const fieldTopicIds = new Set()
      for (const phase of field.phases) {
        fieldPhaseIds.add(phase.id)
        for (const topic of phase.topics || []) {
          fieldTopicIds.add(getTopicId(phase.id, topic.name))
        }
      }

      const next = new Set(completedRef.current)
      const nextTs = { ...timestampsRef.current }
      const nextNotes = { ...notesRef.current }
      for (const id of fieldTopicIds) {
        next.delete(id)
        delete nextTs[id]
        delete nextNotes[id]
      }
      const nextProjects = { ...projectsRef.current }
      for (const pid of fieldPhaseIds) {
        delete nextProjects[pid]
      }

      completedRef.current = next
      timestampsRef.current = nextTs
      notesRef.current = nextNotes
      projectsRef.current = nextProjects

      setCompleted(next)
      setTopicCompletedAt(nextTs)
      setTopicNotes(nextNotes)
      setPhaseProjects(nextProjects)

      persistSnapshot(
        {
          completed: next,
          topicCompletedAt: nextTs,
          topicNotes: nextNotes,
          phaseProjects: nextProjects,
        },
        { skipRemote: true }
      )
      resetRemoteProgress(fieldId, user?.id || 'guest')
    },
    [user?.id, persistSnapshot]
  )

  const resetAll = useCallback(() => {
    const next = new Set()
    const nextTs = {}
    const nextNotes = {}
    const nextBookmarks = new Set()
    const nextProjects = {}

    completedRef.current = next
    timestampsRef.current = nextTs
    notesRef.current = nextNotes
    bookmarksRef.current = nextBookmarks
    projectsRef.current = nextProjects
    lastVisitedRef.current = null

    setCompleted(next)
    setTopicCompletedAt(nextTs)
    setTopicNotes(nextNotes)
    setBookmarkedUrls(nextBookmarks)
    setPhaseProjects(nextProjects)
    setLastVisitedFieldId(null)

    persistSnapshot(
      {
        completed: next,
        topicCompletedAt: nextTs,
        topicNotes: nextNotes,
        bookmarkedUrls: nextBookmarks,
        phaseProjects: nextProjects,
        lastVisitedFieldId: null,
      },
      { skipRemote: true }
    )
    resetRemoteProgress(null, user?.id || 'guest')
  }, [user?.id, persistSnapshot])

  const value = useMemo(
    () => ({
      completed,
      topicCompletedAt,
      topicNotes,
      bookmarkedUrls,
      phaseProjects,
      isLoaded,
      lastVisitedFieldId,
      toggleTopic,
      setTopicNote,
      toggleBookmark,
      savePhaseProject,
      clearPhaseProject,
      getPhaseProgress,
      getFieldProgress,
      resetField,
      resetAll,
      setLastVisited,
    }),
    [
      completed,
      topicCompletedAt,
      topicNotes,
      bookmarkedUrls,
      phaseProjects,
      isLoaded,
      lastVisitedFieldId,
      toggleTopic,
      setTopicNote,
      toggleBookmark,
      savePhaseProject,
      clearPhaseProject,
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
