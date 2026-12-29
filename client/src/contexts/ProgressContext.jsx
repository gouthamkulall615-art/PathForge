import { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react'
import {
  loadProgressWithMeta,
  saveProgressPatch,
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
  const isLoadedRef = useRef(false)
  const remoteSyncedRef = useRef(false)

  useEffect(() => { completedRef.current = completed }, [completed])
  useEffect(() => { timestampsRef.current = topicCompletedAt }, [topicCompletedAt])
  useEffect(() => { notesRef.current = topicNotes }, [topicNotes])
  useEffect(() => { bookmarksRef.current = bookmarkedUrls }, [bookmarkedUrls])
  useEffect(() => { projectsRef.current = phaseProjects }, [phaseProjects])
  useEffect(() => { lastVisitedRef.current = lastVisitedFieldId }, [lastVisitedFieldId])

  const applyProgressData = useCallback((data) => {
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
  }, [])

  useEffect(() => {
    let mounted = true
    const currentUid = user?.id || 'guest'
    isLoadedRef.current = false
    remoteSyncedRef.current = currentUid === 'guest'

    loadProgressWithMeta(currentUid).then(({ data, remoteSynced }) => {
      if (!mounted) return
      applyProgressData(data)
      remoteSyncedRef.current = remoteSynced
      isLoadedRef.current = true
      setIsLoaded(true)
    })

    return () => {
      mounted = false
    }
  }, [user?.id, applyProgressData])

  // Re-sync from cloud when returning to a tab so laptop and phone stay up to date
  useEffect(() => {
    if (!user?.id) return undefined
    let active = true

    const handleVisibility = () => {
      if (document.visibilityState !== 'visible') return
      loadProgressWithMeta(user.id).then(({ data, remoteSynced, usedRemote }) => {
        if (!active || !usedRemote) return
        applyProgressData(data)
        remoteSyncedRef.current = remoteSynced
      })
    }

    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      active = false
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [user?.id, applyProgressData])

  const persistPatch = useCallback(
    (patch, options = {}) => {
      const currentUid = user?.id || 'guest'
      const skipRemote =
        Boolean(options.skipRemote) || (currentUid !== 'guest' && !remoteSyncedRef.current)
      saveProgressPatch(patch, currentUid, { skipRemote })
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
      persistPatch({
        completedTopicIds: Array.from(next),
        topicCompletedAt: nextTs,
      })
    },
    [persistPatch]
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
      persistPatch({ topicNotes: nextNotes })
    },
    [persistPatch]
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
      persistPatch({ bookmarkedResourceUrls: Array.from(next) })
    },
    [persistPatch]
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
      persistPatch({ phaseProjects: nextProjects })
      return { ok: true }
    },
    [persistPatch]
  )

  const clearPhaseProject = useCallback(
    (phaseId) => {
      if (!phaseId || !projectsRef.current[phaseId]) return
      const nextProjects = { ...projectsRef.current }
      delete nextProjects[phaseId]
      projectsRef.current = nextProjects
      setPhaseProjects(nextProjects)
      persistPatch({ phaseProjects: nextProjects })
    },
    [persistPatch]
  )

  const setLastVisited = useCallback(
    (fieldId) => {
      if (!isLoadedRef.current || !fieldId || lastVisitedRef.current === fieldId) return
      lastVisitedRef.current = fieldId
      setLastVisitedFieldId(fieldId)
      persistPatch({ lastVisitedFieldId: fieldId })
    },
    [persistPatch]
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

      persistPatch(
        {
          completedTopicIds: Array.from(next),
          topicCompletedAt: nextTs,
          topicNotes: nextNotes,
          phaseProjects: nextProjects,
        },
        { skipRemote: true }
      )
      resetRemoteProgress(fieldId, user?.id || 'guest')
    },
    [user?.id, persistPatch]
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

    persistPatch(
      {
        completedTopicIds: [],
        topicCompletedAt: {},
        topicNotes: {},
        bookmarkedResourceUrls: [],
        phaseProjects: {},
        lastVisitedFieldId: null,
      },
      { skipRemote: true }
    )
    resetRemoteProgress(null, user?.id || 'guest')
  }, [user?.id, persistPatch])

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
