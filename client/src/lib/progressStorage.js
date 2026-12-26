import { apiFetch, setApiSessionToken } from './apiClient'

const BASE_KEY = 'pathforge:progress:v1'
const GUEST_KEY = `${BASE_KEY}:guest`

const BASE_PROFILE_KEY = 'pathforge:profile:v1'
const GUEST_PROFILE_KEY = `${BASE_PROFILE_KEY}:guest`

const BASE_UI_PREFS_KEY = 'pathforge:uiprefs:v1'
const GUEST_UI_PREFS_KEY = `${BASE_UI_PREFS_KEY}:guest`

const DEFAULT_STATE = {
  completedTopicIds: [],
  lastVisitedFieldId: null,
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

/**
 * Sets the active user context and optional session token for API sync.
 * @param {string|null} userId
 * @param {string|null} [sessionToken]
 */
export function setActiveUser(userId, sessionToken) {
  currentActiveUserId = typeof userId === 'string' && userId.trim() ? userId.trim() : null
  if (sessionToken !== undefined) {
    setApiSessionToken(sessionToken)
  }
  hasRemoteSession = Boolean(currentActiveUserId)
}

/**
 * Gets the current active user ID (null for guest).
 * @returns {string|null}
 */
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
      return { ...DEFAULT_STATE }
    }

    const key = resolveStorageKey(userId)
    let raw = window.localStorage.getItem(key)

    // Backward-compatibility: migrate legacy un-suffixed guest key if present
    if (!raw && key === GUEST_KEY) {
      const legacyRaw = window.localStorage.getItem(BASE_KEY)
      if (legacyRaw) {
        raw = legacyRaw
        window.localStorage.setItem(GUEST_KEY, legacyRaw)
      }
    }

    if (!raw) return { ...DEFAULT_STATE }

    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_STATE }

    const completedTopicIds = Array.isArray(parsed.completedTopicIds)
      ? parsed.completedTopicIds.filter((id) => typeof id === 'string')
      : []

    const lastVisitedFieldId =
      typeof parsed.lastVisitedFieldId === 'string' && parsed.lastVisitedFieldId.trim().length > 0
        ? parsed.lastVisitedFieldId.trim()
        : null

    return { completedTopicIds, lastVisitedFieldId }
  } catch (err) {
    console.warn('[progressStorage] Failed to load progress from localStorage:', err)
    return { ...DEFAULT_STATE }
  }
}

function writeLocalProgress(data, userId) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return

    const key = resolveStorageKey(userId)
    const payload = {
      completedTopicIds: Array.isArray(data?.completedTopicIds)
        ? data.completedTopicIds.filter((id) => typeof id === 'string')
        : [],
      lastVisitedFieldId:
        typeof data?.lastVisitedFieldId === 'string' && data.lastVisitedFieldId.trim().length > 0
          ? data.lastVisitedFieldId.trim()
          : null,
      updatedAt: new Date().toISOString(),
    }

    window.localStorage.setItem(key, JSON.stringify(payload))
  } catch (err) {
    console.warn('[progressStorage] Failed to save progress to localStorage:', err)
  }
}

/**
 * Loads progress data (from cloud API when signed in, with localStorage cache fallback).
 * @param {string|null} [userId]
 * @returns {Promise<{ completedTopicIds: string[], lastVisitedFieldId: string|null }>}
 */
export async function loadProgress(userId) {
  const local = readLocalProgress(userId)

  if (!shouldSyncRemote(userId)) {
    return local
  }

  try {
    const res = await apiFetch('/api/progress')
    const remote = {
      completedTopicIds: Array.isArray(res?.data?.completedTopicIds)
        ? res.data.completedTopicIds.filter((id) => typeof id === 'string')
        : [],
      lastVisitedFieldId:
        typeof res?.data?.lastVisitedFieldId === 'string' && res.data.lastVisitedFieldId.trim()
          ? res.data.lastVisitedFieldId.trim()
          : null,
    }
    writeLocalProgress(remote, userId)
    return remote
  } catch (err) {
    if (err?.status !== 401) {
      reportSyncError('loadProgress', err)
    }
    return local
  }
}

/**
 * Saves progress locally immediately and syncs to the backend API when signed in.
 * @param {{ completedTopicIds: string[], lastVisitedFieldId?: string|null }} data
 * @param {string|null} [userId]
 * @param {{ skipRemote?: boolean }} [options]
 * @returns {Promise<boolean>} whether remote sync succeeded (or was not needed)
 */
export async function saveProgress(data, userId, options = {}) {
  const cleanPayload = {
    completedTopicIds: Array.isArray(data?.completedTopicIds)
      ? Array.from(new Set(data.completedTopicIds.filter((id) => typeof id === 'string')))
      : [],
    lastVisitedFieldId:
      typeof data?.lastVisitedFieldId === 'string' && data.lastVisitedFieldId.trim().length > 0
        ? data.lastVisitedFieldId.trim()
        : null,
  }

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

/**
 * Resets progress on the backend (single track via `?fieldId=`, or all tracks when omitted).
 * @param {string|null} [fieldId]
 * @param {string|null} [userId]
 * @returns {Promise<void>}
 */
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

/**
 * On login, merges any guest progress into the authenticated user's account via the server API.
 * Clears guest localStorage only after the server confirms the merge so nothing is lost on errors.
 *
 * @param {string} userId
 * @returns {Promise<{ merged: boolean, totalCompleted: number }>}
 */
export async function mergeGuestProgressIntoUser(userId) {
  if (!userId) return { merged: false, totalCompleted: 0 }

  const guestProgress = readLocalProgress('guest')
  const localUserProgress = readLocalProgress(userId)

  if (shouldSyncRemote(userId)) {
    try {
      if (guestProgress.completedTopicIds.length > 0 || guestProgress.lastVisitedFieldId) {
        const res = await apiFetch('/api/progress/merge-guest', {
          method: 'POST',
          body: JSON.stringify({
            guestCompletedTopicIds: guestProgress.completedTopicIds,
            guestLastVisitedFieldId: guestProgress.lastVisitedFieldId,
          }),
        })

        const merged = {
          completedTopicIds: Array.isArray(res?.data?.completedTopicIds)
            ? res.data.completedTopicIds
            : [],
          lastVisitedFieldId: res?.data?.lastVisitedFieldId || null,
        }
        writeLocalProgress(merged, userId)

        // Clear guest progress only after confirmed server merge
        writeLocalProgress(DEFAULT_STATE, 'guest')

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
      // Fall through to local union merge so progress isn't lost offline
    }
  }

  try {
    if (guestProgress.completedTopicIds.length > 0) {
      const unionSet = new Set([
        ...localUserProgress.completedTopicIds,
        ...guestProgress.completedTopicIds,
      ])
      const mergedTopics = Array.from(unionSet)
      const mergedLastVisited =
        localUserProgress.lastVisitedFieldId || guestProgress.lastVisitedFieldId || null

      writeLocalProgress(
        { completedTopicIds: mergedTopics, lastVisitedFieldId: mergedLastVisited },
        userId
      )
      return { merged: true, totalCompleted: mergedTopics.length }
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
    const key = resolveProfileKey(userId)
    const raw = window.localStorage.getItem(key)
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
    const key = resolveProfileKey(userId)
    const payload = {
      answers: profileData?.answers || {},
      generatedRoadmap: profileData?.generatedRoadmap || null,
      completedAt: profileData?.completedAt || new Date().toISOString(),
      version: 1,
    }
    window.localStorage.setItem(key, JSON.stringify(payload))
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

/**
 * Loads the user's quiz profile and personalized roadmap.
 * @param {string|null} [userId]
 * @returns {Promise<{ answers: Object, generatedRoadmap: Object, completedAt: string, version: number }|null>}
 */
export async function loadProfile(userId) {
  const local = readLocalProfile(userId)

  if (!shouldSyncRemote(userId)) {
    return local
  }

  try {
    const res = await apiFetch('/api/profile')
    if (res?.data && res.data.answers && res.data.generatedRoadmap) {
      const normalized = {
        answers: res.data.answers,
        generatedRoadmap: res.data.generatedRoadmap,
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

/**
 * Saves the user's quiz profile locally and to the backend API when signed in.
 * @param {{ answers: Object, generatedRoadmap: Object }} profileData
 * @param {string|null} [userId]
 * @returns {Promise<boolean>} whether remote sync succeeded (or was not needed)
 */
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
    await apiFetch('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    })
    return true
  } catch (err) {
    if (err?.status !== 401) {
      reportSyncError('saveProfile', err)
    }
    return false
  }
}

/**
 * Clears the user's profile locally and on the backend API when signed in.
 * @param {string|null} [userId]
 * @returns {Promise<void>}
 */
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

/**
 * Adopts a guest quiz profile upon sign-in if the user does not yet have one.
 * @param {string} userId
 * @returns {Promise<boolean>}
 */
export async function adoptGuestProfile(userId) {
  if (!userId) return false
  try {
    const existingUserProfile = await loadProfile(userId)
    if (existingUserProfile) return false

    const guestProfile = readLocalProfile('guest')
    if (guestProfile) {
      const synced = await saveProfile(guestProfile, userId)
      if (synced) {
        removeLocalProfile('guest')
      }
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
      return { viewMode: null, focusMode: null }
    }
    const raw = window.localStorage.getItem(resolveUiPrefsKey(userId))
    if (!raw) return { viewMode: null, focusMode: null }
    const parsed = JSON.parse(raw)
    return {
      viewMode: parsed?.viewMode === 'list' || parsed?.viewMode === 'map' ? parsed.viewMode : null,
      focusMode: typeof parsed?.focusMode === 'boolean' ? parsed.focusMode : null,
    }
  } catch (err) {
    console.warn('[progressStorage] Failed to load UI prefs:', err)
    return { viewMode: null, focusMode: null }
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

/**
 * Loads UI preferences (e.g. viewMode 'map' | 'list', focusMode boolean).
 * @param {string|null} [userId]
 * @returns {Promise<{ viewMode: 'map'|'list'|null, focusMode: boolean|null }>}
 */
export async function loadUiPrefs(userId) {
  const local = readLocalUiPrefs(userId)

  if (!shouldSyncRemote(userId)) {
    return local
  }

  try {
    const res = await apiFetch('/api/uiprefs')
    const remote = {
      viewMode: res?.data?.viewMode === 'list' || res?.data?.viewMode === 'map' ? res.data.viewMode : null,
      focusMode: typeof res?.data?.focusMode === 'boolean' ? res.data.focusMode : null,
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

/**
 * Saves UI preferences locally and syncs to the backend API when signed in.
 * @param {{ viewMode?: 'map'|'list', focusMode?: boolean }} prefs
 * @param {string|null} [userId]
 * @returns {Promise<void>}
 */
export async function saveUiPrefs(prefs, userId) {
  writeLocalUiPrefs(prefs, userId)

  if (!shouldSyncRemote(userId)) return

  try {
    await apiFetch('/api/uiprefs', {
      method: 'PUT',
      body: JSON.stringify(prefs),
    })
  } catch (err) {
    if (err?.status !== 401) {
      reportSyncError('saveUiPrefs', err)
    }
  }
}
