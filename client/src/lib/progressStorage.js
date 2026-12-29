import { apiFetch, setApiSessionToken } from './apiClient'

const BASE_KEY = 'pathforge:progress:v1'
const GUEST_KEY = `${BASE_KEY}:guest`

const BASE_PROFILE_KEY = 'pathforge:profile:v1'
const GUEST_PROFILE_KEY = `${BASE_PROFILE_KEY}:guest`

const BASE_UI_PREFS_KEY = 'pathforge:uiprefs:v1'
const GUEST_UI_PREFS_KEY = `${BASE_UI_PREFS_KEY}:guest`

const MAX_NOTE_LENGTH = 2000
const MAX_BOOKMARKS = 500
const MAX_URL_LENGTH = 500
const MAX_PROJECT_TITLE = 140
const MAX_PROJECT_NOTE = 600
const VALID_LANG_FILTERS = new Set(['all', 'en', 'hi'])

function createDefaultState() {
  return {
    completedTopicIds: [],
    topicCompletedAt: {},
    topicNotes: {},
    bookmarkedResourceUrls: [],
    phaseProjects: {},
    lastVisitedFieldId: null,
  }
}

// In-memory reference to the current active user ID (null for guest)
let currentActiveUserId = null
let hasRemoteSession = false
let syncErrorHandler = null

export function setSyncErrorHandler(fn) {
  syncErrorHandler = typeof fn === 'function' ? fn : null
}

function reportSyncError(action, err) {
  console.warn(`[progressStorage] Cloud sync failed (${action}):`, err?.message || err)
  syncErrorHandler?.(err, action)
}

export function sanitizeHttpUrl(raw) {
  if (typeof raw !== 'string') return ''
  const trimmed = raw.trim()
  if (!trimmed || trimmed.length > MAX_URL_LENGTH) return ''
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return ''
    return parsed.href
  } catch {
    return ''
  }
}

function sanitizeTimestamps(raw, allowedTopicIds) {
  const out = {}
  if (!raw || typeof raw !== 'object') return out
  const allowedSet = allowedTopicIds ? new Set(allowedTopicIds) : null

  for (const [key, val] of Object.entries(raw)) {
    if (typeof key !== 'string' || !key.trim()) continue
    if (allowedSet && !allowedSet.has(key)) continue
    if (typeof val !== 'string') continue
    const ms = Date.parse(val)
    if (!Number.isFinite(ms)) continue
    out[key] = new Date(ms).toISOString()
  }
  return out
}

function sanitizeNotes(raw) {
  const out = {}
  if (!raw || typeof raw !== 'object') return out
  for (const [key, val] of Object.entries(raw)) {
    if (typeof key !== 'string' || !key.trim()) continue
    if (typeof val !== 'string') continue
    const trimmed = val.slice(0, MAX_NOTE_LENGTH).trim()
    if (!trimmed) continue
    out[key.trim()] = trimmed
  }
  return out
}

function sanitizeBookmarks(raw) {
  if (!Array.isArray(raw)) return []
  const seen = new Set()
  const out = []
  for (const entry of raw) {
    const url = sanitizeHttpUrl(entry)
    if (!url || seen.has(url)) continue
    seen.add(url)
    out.push(url)
    if (out.length >= MAX_BOOKMARKS) break
  }
  return out
}

function sanitizePhaseProjects(raw) {
  const out = {}
  if (!raw || typeof raw !== 'object') return out
  for (const [phaseId, value] of Object.entries(raw)) {
    if (typeof phaseId !== 'string' || !phaseId.trim()) continue
    if (!value || typeof value !== 'object') continue
    const title = typeof value.title === 'string' ? value.title.trim().slice(0, MAX_PROJECT_TITLE) : ''
    const repoUrl = sanitizeHttpUrl(value.repoUrl)
    const liveUrl = sanitizeHttpUrl(value.liveUrl)
    const note = typeof value.note === 'string' ? value.note.trim().slice(0, MAX_PROJECT_NOTE) : ''
    if (!title && !repoUrl && !liveUrl && !note) continue
    const updatedMs = typeof value.updatedAt === 'string' ? Date.parse(value.updatedAt) : NaN
    out[phaseId.trim()] = {
      title,
      repoUrl,
      liveUrl,
      note,
      updatedAt: Number.isFinite(updatedMs) ? new Date(updatedMs).toISOString() : new Date().toISOString(),
    }
  }
  return out
}

function normalizeProgress(raw) {
  if (!raw || typeof raw !== 'object') return createDefaultState()

  const completedTopicIds = Array.isArray(raw.completedTopicIds)
    ? Array.from(new Set(raw.completedTopicIds.filter((id) => typeof id === 'string' && id.trim())))
    : []

  return {
    completedTopicIds,
    topicCompletedAt: sanitizeTimestamps(raw.topicCompletedAt, completedTopicIds),
    topicNotes: sanitizeNotes(raw.topicNotes),
    bookmarkedResourceUrls: sanitizeBookmarks(raw.bookmarkedResourceUrls),
    phaseProjects: sanitizePhaseProjects(raw.phaseProjects),
    lastVisitedFieldId:
      typeof raw.lastVisitedFieldId === 'string' && raw.lastVisitedFieldId.trim().length > 0
        ? raw.lastVisitedFieldId.trim()
        : null,
  }
}

export function setActiveUser(userId, sessionToken) {
  currentActiveUserId = typeof userId === 'string' && userId.trim() ? userId.trim() : null
  if (sessionToken !== undefined) {
    setApiSessionToken(sessionToken)
  }
  hasRemoteSession = Boolean(currentActiveUserId)
}

export function getActiveUser() {
  return currentActiveUserId
}

function shouldSyncRemote(userId) {
  const targetId = userId !== undefined ? userId : currentActiveUserId
  return Boolean(hasRemoteSession && targetId && targetId !== 'guest' && targetId === currentActiveUserId)
}

function resolveStorageKey(userId) {
  const targetId = userId !== undefined ? userId : currentActiveUserId
  if (targetId && targetId !== 'guest') {
    return `${BASE_KEY}:${targetId}`
  }
  return GUEST_KEY
}

function readLocalProgress(userId) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return createDefaultState()
    }

    const key = resolveStorageKey(userId)
    let raw = window.localStorage.getItem(key)

    if (!raw && key === GUEST_KEY) {
      const legacyRaw = window.localStorage.getItem(BASE_KEY)
      if (legacyRaw) {
        raw = legacyRaw
        window.localStorage.setItem(GUEST_KEY, legacyRaw)
      }
    }

    if (!raw) return createDefaultState()
    return normalizeProgress(JSON.parse(raw))
  } catch (err) {
    console.warn('[progressStorage] Failed to load progress from localStorage:', err)
    return createDefaultState()
  }
}

function writeLocalProgress(data, userId) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return
    const key = resolveStorageKey(userId)
    const normalized = normalizeProgress(data)
    window.localStorage.setItem(
      key,
      JSON.stringify({ ...normalized, updatedAt: new Date().toISOString() })
    )
  } catch (err) {
    console.warn('[progressStorage] Failed to save progress to localStorage:', err)
  }
}

export async function loadProgressWithMeta(userId) {
  const local = readLocalProgress(userId)

  if (!shouldSyncRemote(userId)) {
    return { data: local, remoteSynced: true, usedRemote: false }
  }

  try {
    const res = await apiFetch('/api/progress')
    const remote = normalizeProgress(res?.data)
    writeLocalProgress(remote, userId)
    return { data: remote, remoteSynced: true, usedRemote: true }
  } catch (err) {
    if (err?.status !== 401) {
      reportSyncError('loadProgress', err)
    }
    return { data: local, remoteSynced: false, usedRemote: false }
  }
}

export async function loadProgress(userId) {
  const result = await loadProgressWithMeta(userId)
  return result.data
}

export async function saveProgress(data, userId, options = {}) {
  const cleanPayload = normalizeProgress(data)
  writeLocalProgress(cleanPayload, userId)

  if (options.skipRemote || !shouldSyncRemote(userId)) return true

  try {
    await apiFetch('/api/progress', {
      method: 'PUT',
      body: JSON.stringify(cleanPayload),
    })
    return true
  } catch (err) {
    if (err?.status !== 401) {
      reportSyncError('saveProgress', err)
    }
    return false
  }
}

export async function saveProgressPatch(patch, userId, options = {}) {
  const safePatch = {}
  if (patch.completedTopicIds !== undefined) {
    safePatch.completedTopicIds = Array.isArray(patch.completedTopicIds)
      ? Array.from(new Set(patch.completedTopicIds.filter((id) => typeof id === 'string' && id.trim())))
      : []
  }
  if (patch.topicCompletedAt !== undefined) {
    safePatch.topicCompletedAt = sanitizeTimestamps(
      patch.topicCompletedAt,
      safePatch.completedTopicIds
    )
  }
  if (patch.topicNotes !== undefined) {
    safePatch.topicNotes = sanitizeNotes(patch.topicNotes)
  }
  if (patch.bookmarkedResourceUrls !== undefined) {
    safePatch.bookmarkedResourceUrls = sanitizeBookmarks(patch.bookmarkedResourceUrls)
  }
  if (patch.phaseProjects !== undefined) {
    safePatch.phaseProjects = sanitizePhaseProjects(patch.phaseProjects)
  }
  if (patch.lastVisitedFieldId !== undefined) {
    safePatch.lastVisitedFieldId =
      typeof patch.lastVisitedFieldId === 'string' && patch.lastVisitedFieldId.trim()
        ? patch.lastVisitedFieldId.trim()
        : null
  }

  const currentLocal = readLocalProgress(userId)
  writeLocalProgress({ ...currentLocal, ...safePatch }, userId)

  if (options.skipRemote || !shouldSyncRemote(userId)) return true
  if (Object.keys(safePatch).length === 0) return true

  try {
    await apiFetch('/api/progress', {
      method: 'PUT',
      body: JSON.stringify(safePatch),
    })
    return true
  } catch (err) {
    if (err?.status !== 401) {
      reportSyncError('saveProgressPatch', err)
    }
    return false
  }
}

export async function resetRemoteProgress(fieldId = null, userId) {
  if (!shouldSyncRemote(userId)) return

  try {
    const query = fieldId ? `?fieldId=${encodeURIComponent(fieldId)}` : ''
    await apiFetch(`/api/progress${query}`, { method: 'DELETE' })
  } catch (err) {
    if (err?.status !== 401) {
      reportSyncError('resetProgress', err)
    }
  }
}

export async function mergeGuestProgressIntoUser(userId) {
  if (!userId) return { merged: false, totalCompleted: 0 }

  const guestProgress = readLocalProgress('guest')
  const localUserProgress = readLocalProgress(userId)
  const hasGuestData =
    guestProgress.completedTopicIds.length > 0 ||
    Object.keys(guestProgress.topicNotes).length > 0 ||
    guestProgress.bookmarkedResourceUrls.length > 0 ||
    Object.keys(guestProgress.phaseProjects).length > 0 ||
    Boolean(guestProgress.lastVisitedFieldId)

  if (shouldSyncRemote(userId)) {
    try {
      if (hasGuestData) {
        const res = await apiFetch('/api/progress/merge-guest', {
          method: 'POST',
          body: JSON.stringify({
            guestCompletedTopicIds: guestProgress.completedTopicIds,
            guestTopicCompletedAt: guestProgress.topicCompletedAt,
            guestTopicNotes: guestProgress.topicNotes,
            guestBookmarkedResourceUrls: guestProgress.bookmarkedResourceUrls,
            guestPhaseProjects: guestProgress.phaseProjects,
            guestLastVisitedFieldId: guestProgress.lastVisitedFieldId,
          }),
        })

        const merged = normalizeProgress(res?.data)
        writeLocalProgress(merged, userId)
        writeLocalProgress(createDefaultState(), 'guest')

        return {
          merged: guestProgress.completedTopicIds.length > 0,
          totalCompleted: merged.completedTopicIds.length,
        }
      }

      const existing = await loadProgress(userId)
      return { merged: false, totalCompleted: existing.completedTopicIds.length }
    } catch (err) {
      if (err?.status !== 401) {
        reportSyncError('mergeGuestProgress', err)
      }
    }
  }

  try {
    if (hasGuestData) {
      const unionTopics = Array.from(
        new Set([...localUserProgress.completedTopicIds, ...guestProgress.completedTopicIds])
      )
      const mergedTimestamps = { ...localUserProgress.topicCompletedAt }
      for (const [id, iso] of Object.entries(guestProgress.topicCompletedAt)) {
        if (!mergedTimestamps[id] || Date.parse(iso) < Date.parse(mergedTimestamps[id])) {
          mergedTimestamps[id] = iso
        }
      }
      const mergedNotes = { ...guestProgress.topicNotes, ...localUserProgress.topicNotes }
      const mergedBookmarks = sanitizeBookmarks([
        ...localUserProgress.bookmarkedResourceUrls,
        ...guestProgress.bookmarkedResourceUrls,
      ])
      const mergedProjects = {
        ...guestProgress.phaseProjects,
        ...localUserProgress.phaseProjects,
      }
      const mergedLastVisited =
        localUserProgress.lastVisitedFieldId || guestProgress.lastVisitedFieldId || null

      writeLocalProgress(
        {
          completedTopicIds: unionTopics,
          topicCompletedAt: mergedTimestamps,
          topicNotes: mergedNotes,
          bookmarkedResourceUrls: mergedBookmarks,
          phaseProjects: mergedProjects,
          lastVisitedFieldId: mergedLastVisited,
        },
        userId
      )
      return { merged: guestProgress.completedTopicIds.length > 0, totalCompleted: unionTopics.length }
    }

    return { merged: false, totalCompleted: localUserProgress.completedTopicIds.length }
  } catch (err) {
    console.warn('[progressStorage] Error merging guest progress locally:', err)
    return { merged: false, totalCompleted: 0 }
  }
}

function resolveProfileKey(userId) {
  const targetId = userId !== undefined ? userId : currentActiveUserId
  if (targetId && targetId !== 'guest') {
    return `${BASE_PROFILE_KEY}:${targetId}`
  }
  return GUEST_PROFILE_KEY
}

function readLocalProfile(userId) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null
    const raw = window.localStorage.getItem(resolveProfileKey(userId))
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || !parsed.answers || !parsed.generatedRoadmap) {
      return null
    }
    return parsed
  } catch (err) {
    console.warn('[progressStorage] Failed to load profile from localStorage:', err)
    return null
  }
}

function writeLocalProfile(profileData, userId) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return
    const payload = {
      answers: profileData?.answers || {},
      generatedRoadmap: profileData?.generatedRoadmap || null,
      completedAt: profileData?.completedAt || new Date().toISOString(),
      version: 1,
    }
    window.localStorage.setItem(resolveProfileKey(userId), JSON.stringify(payload))
  } catch (err) {
    console.warn('[progressStorage] Failed to save profile to localStorage:', err)
  }
}

function removeLocalProfile(userId) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return
    window.localStorage.removeItem(resolveProfileKey(userId))
  } catch (err) {
    console.warn('[progressStorage] Failed to clear profile from localStorage:', err)
  }
}

export async function loadProfile(userId) {
  const local = readLocalProfile(userId)
  if (!shouldSyncRemote(userId)) return local

  try {
    const res = await apiFetch('/api/profile')
    if (res?.data && res.data.answers && res.data.generatedRoadmap) {
      const normalized = {
        answers: res.data.answers,
        generatedRoadmap: res.data.generatedRoadmap,
        aiBrief: res.data.aiBrief || null,
        completedAt: res.data.completedAt || new Date().toISOString(),
        version: 1,
      }
      writeLocalProfile(normalized, userId)
      return normalized
    }
    removeLocalProfile(userId)
    return null
  } catch (err) {
    if (err?.status !== 401) {
      reportSyncError('loadProfile', err)
    }
    return local
  }
}

export async function saveProfile(profileData, userId) {
  const payload = {
    answers: profileData?.answers || {},
    generatedRoadmap: profileData?.generatedRoadmap || null,
    completedAt: profileData?.completedAt || new Date().toISOString(),
    version: 1,
  }
  writeLocalProfile(payload, userId)
  if (!shouldSyncRemote(userId)) return true

  try {
    await apiFetch('/api/profile', { method: 'PUT', body: JSON.stringify(payload) })
    return true
  } catch (err) {
    if (err?.status !== 401) {
      reportSyncError('saveProfile', err)
    }
    return false
  }
}

export async function clearProfile(userId) {
  removeLocalProfile(userId)
  if (!shouldSyncRemote(userId)) return

  try {
    await apiFetch('/api/profile', { method: 'DELETE' })
  } catch (err) {
    if (err?.status !== 401) {
      reportSyncError('clearProfile', err)
    }
  }
}

export async function adoptGuestProfile(userId) {
  if (!userId) return false
  try {
    const existingUserProfile = await loadProfile(userId)
    if (existingUserProfile) return false

    const guestProfile = readLocalProfile('guest')
    if (guestProfile) {
      const synced = await saveProfile(guestProfile, userId)
      if (synced) removeLocalProfile('guest')
      return true
    }
    return false
  } catch (err) {
    console.warn('[progressStorage] Failed to adopt guest profile:', err)
    return false
  }
}

function resolveUiPrefsKey(userId) {
  const targetId = userId !== undefined ? userId : currentActiveUserId
  if (targetId && targetId !== 'guest') {
    return `${BASE_UI_PREFS_KEY}:${targetId}`
  }
  return GUEST_UI_PREFS_KEY
}

function readLocalUiPrefs(userId) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { viewMode: null, focusMode: null, langFilter: 'all' }
    }
    const raw = window.localStorage.getItem(resolveUiPrefsKey(userId))
    if (!raw) return { viewMode: null, focusMode: null, langFilter: 'all' }
    const parsed = JSON.parse(raw)
    return {
      viewMode: parsed?.viewMode === 'list' || parsed?.viewMode === 'map' ? parsed.viewMode : null,
      focusMode: typeof parsed?.focusMode === 'boolean' ? parsed.focusMode : null,
      langFilter: VALID_LANG_FILTERS.has(parsed?.langFilter) ? parsed.langFilter : 'all',
    }
  } catch (err) {
    console.warn('[progressStorage] Failed to load UI prefs:', err)
    return { viewMode: null, focusMode: null, langFilter: 'all' }
  }
}

function writeLocalUiPrefs(prefs, userId) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return
    const current = readLocalUiPrefs(userId)
    const merged = { ...current, ...prefs }
    window.localStorage.setItem(resolveUiPrefsKey(userId), JSON.stringify(merged))
  } catch (err) {
    console.warn('[progressStorage] Failed to save UI prefs:', err)
  }
}

export async function loadUiPrefs(userId) {
  const local = readLocalUiPrefs(userId)
  if (!shouldSyncRemote(userId)) return local

  try {
    const res = await apiFetch('/api/uiprefs')
    const remote = {
      viewMode: res?.data?.viewMode === 'list' || res?.data?.viewMode === 'map' ? res.data.viewMode : null,
      focusMode: typeof res?.data?.focusMode === 'boolean' ? res.data.focusMode : null,
      langFilter: VALID_LANG_FILTERS.has(res?.data?.langFilter) ? res.data.langFilter : 'all',
    }
    writeLocalUiPrefs(remote, userId)
    return remote
  } catch (err) {
    if (err?.status !== 401) {
      reportSyncError('loadUiPrefs', err)
    }
    return local
  }
}

export async function saveUiPrefs(prefs, userId) {
  const clean = {}
  if (prefs?.viewMode === 'map' || prefs?.viewMode === 'list') clean.viewMode = prefs.viewMode
  if (typeof prefs?.focusMode === 'boolean') clean.focusMode = prefs.focusMode
  if (VALID_LANG_FILTERS.has(prefs?.langFilter)) clean.langFilter = prefs.langFilter

  writeLocalUiPrefs(clean, userId)
  if (!shouldSyncRemote(userId)) return

  try {
    await apiFetch('/api/uiprefs', { method: 'PUT', body: JSON.stringify(clean) })
  } catch (err) {
    if (err?.status !== 401) {
      reportSyncError('saveUiPrefs', err)
    }
  }
}
