import { Progress } from '../models/Progress.js'
import { isDbConnected } from '../config/db.js'
import { getPhaseIdsForField } from '../config/fieldPhases.js'

const MAX_NOTE_LENGTH = 2000
const MAX_BOOKMARKS = 500
const MAX_TOPICS = 500
const MAX_URL_LENGTH = 500
const MAX_PROJECT_TITLE = 140
const MAX_PROJECT_NOTE = 600
const MIN_TIMESTAMP_MS = Date.UTC(2020, 0, 1)
const MAX_FUTURE_SKEW_MS = 24 * 60 * 60 * 1000

function sendDbUnavailable(res) {
  return res.status(503).json({
    success: false,
    code: 'DB_UNAVAILABLE',
    message: 'Database is currently unavailable. Please try again shortly.',
  })
}

function serializeMap(value) {
  if (!value) return {}
  if (value instanceof Map) {
    const out = {}
    for (const [k, v] of value.entries()) {
      out[k] = v && typeof v.toObject === 'function' ? v.toObject() : v
    }
    return out
  }
  if (typeof value === 'object') {
    return { ...value }
  }
  return {}
}

function sanitizeHttpUrl(raw) {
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
  const maxMs = Date.now() + MAX_FUTURE_SKEW_MS

  const entries = raw instanceof Map ? raw.entries() : Object.entries(raw)
  let count = 0
  for (const [key, val] of entries) {
    if (count >= MAX_TOPICS) break
    if (typeof key !== 'string' || !key.trim()) continue
    if (allowedSet && !allowedSet.has(key)) continue
    if (typeof val !== 'string') continue
    const ms = Date.parse(val)
    if (!Number.isFinite(ms) || ms < MIN_TIMESTAMP_MS || ms > maxMs) continue
    out[key] = new Date(ms).toISOString()
    count += 1
  }
  return out
}

function sanitizeTopicIds(raw) {
  if (!Array.isArray(raw)) return []
  const seen = new Set()
  const out = []
  for (const id of raw) {
    if (typeof id !== 'string') continue
    const trimmed = id.trim()
    if (!trimmed || trimmed.length > 160 || seen.has(trimmed)) continue
    seen.add(trimmed)
    out.push(trimmed)
    if (out.length >= MAX_TOPICS) break
  }
  return out
}

function sanitizeFieldId(raw) {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed) return null
  return getPhaseIdsForField(trimmed) ? trimmed : null
}

function sanitizeNotes(raw) {
  const out = {}
  if (!raw || typeof raw !== 'object') return out
  const entries = raw instanceof Map ? raw.entries() : Object.entries(raw)
  let count = 0
  for (const [key, val] of entries) {
    if (count >= MAX_TOPICS) break
    if (typeof key !== 'string' || !key.trim() || key.length > 160) continue
    if (typeof val !== 'string') continue
    const trimmed = val.slice(0, MAX_NOTE_LENGTH).trim()
    if (!trimmed) continue
    out[key.trim()] = trimmed
    count += 1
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
  const entries = raw instanceof Map ? raw.entries() : Object.entries(raw)
  for (const [phaseId, value] of entries) {
    if (typeof phaseId !== 'string' || !phaseId.trim()) continue
    if (!value || typeof value !== 'object') continue
    const plain = typeof value.toObject === 'function' ? value.toObject() : value
    const title = typeof plain.title === 'string' ? plain.title.trim().slice(0, MAX_PROJECT_TITLE) : ''
    const repoUrl = sanitizeHttpUrl(plain.repoUrl)
    const liveUrl = sanitizeHttpUrl(plain.liveUrl)
    const note = typeof plain.note === 'string' ? plain.note.trim().slice(0, MAX_PROJECT_NOTE) : ''
    if (!title && !repoUrl && !liveUrl && !note) continue
    const updatedMs = typeof plain.updatedAt === 'string' ? Date.parse(plain.updatedAt) : NaN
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

function formatProgressResponse(doc) {
  return {
    completedTopicIds: doc?.completedTopicIds || [],
    topicCompletedAt: serializeMap(doc?.topicCompletedAt),
    topicNotes: serializeMap(doc?.topicNotes),
    bookmarkedResourceUrls: doc?.bookmarkedResourceUrls || [],
    phaseProjects: serializeMap(doc?.phaseProjects),
    lastVisitedFieldId: doc?.lastVisitedFieldId || null,
  }
}

/**
 * Loads progress, timestamps, notes, bookmarks, and phase projects for the authenticated user.
 * GET /api/progress
 */
export async function getProgress(req, res, next) {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res)

    const doc = await Progress.findOne({ userId: req.user.id })
    return res.status(200).json({
      success: true,
      data: formatProgressResponse(doc),
    })
  } catch (err) {
    next(err)
  }
}

/**
 * Saves progress, timestamps, notes, bookmarks, and phase projects for the authenticated user.
 * Supports partial updates so changing one slice (e.g. `lastVisitedFieldId`) never overwrites others.
 * PUT /api/progress
 */
export async function saveProgress(req, res, next) {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res)

    const userId = req.user.id
    const body = req.body || {}

    const setFields = { userId }

    if (body.completedTopicIds !== undefined) {
      const cleanTopics = sanitizeTopicIds(body.completedTopicIds)
      setFields.completedTopicIds = cleanTopics
      if (body.topicCompletedAt !== undefined) {
        setFields.topicCompletedAt = sanitizeTimestamps(body.topicCompletedAt, cleanTopics)
      }
    } else if (body.topicCompletedAt !== undefined) {
      const existing = await Progress.findOne({ userId }, { completedTopicIds: 1 }).lean()
      setFields.topicCompletedAt = sanitizeTimestamps(
        body.topicCompletedAt,
        existing?.completedTopicIds || []
      )
    }

    if (body.lastVisitedFieldId !== undefined) {
      setFields.lastVisitedFieldId = sanitizeFieldId(body.lastVisitedFieldId)
    }

    if (body.topicNotes !== undefined) {
      setFields.topicNotes = sanitizeNotes(body.topicNotes)
    }
    if (body.bookmarkedResourceUrls !== undefined) {
      setFields.bookmarkedResourceUrls = sanitizeBookmarks(body.bookmarkedResourceUrls)
    }
    if (body.phaseProjects !== undefined) {
      setFields.phaseProjects = sanitizePhaseProjects(body.phaseProjects)
    }

    const doc = await Progress.findOneAndUpdate(
      { userId },
      { $set: setFields },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    )

    return res.status(200).json({
      success: true,
      data: formatProgressResponse(doc),
    })
  } catch (err) {
    next(err)
  }
}

/**
 * Merges guest progress, timestamps, notes, bookmarks, and phase projects into user's account.
 * POST /api/progress/merge-guest
 */
export async function mergeGuestProgress(req, res, next) {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res)

    const userId = req.user.id
    const {
      guestCompletedTopicIds = [],
      guestTopicCompletedAt = {},
      guestTopicNotes = {},
      guestBookmarkedResourceUrls = [],
      guestPhaseProjects = {},
      guestLastVisitedFieldId = null,
    } = req.body || {}

    const validGuestTopics = sanitizeTopicIds(guestCompletedTopicIds)
    const cleanGuestFieldId = sanitizeFieldId(guestLastVisitedFieldId)
    const cleanGuestNotes = sanitizeNotes(guestTopicNotes)
    const cleanGuestBookmarks = sanitizeBookmarks(guestBookmarkedResourceUrls)
    const cleanGuestProjects = sanitizePhaseProjects(guestPhaseProjects)

    const doc = await Progress.findOne({ userId })
    const hasAnythingToMerge =
      validGuestTopics.length > 0 ||
      Object.keys(cleanGuestNotes).length > 0 ||
      cleanGuestBookmarks.length > 0 ||
      Object.keys(cleanGuestProjects).length > 0 ||
      Boolean(cleanGuestFieldId)

    if (!hasAnythingToMerge) {
      return res.status(200).json({
        success: true,
        message: 'No guest data to merge.',
        data: formatProgressResponse(doc),
      })
    }

    const existingTopics = new Set(doc?.completedTopicIds || [])
    for (const id of validGuestTopics) existingTopics.add(id)
    const mergedTopics = Array.from(existingTopics)

    const existingTimestamps = serializeMap(doc?.topicCompletedAt)
    const cleanGuestTs = sanitizeTimestamps(guestTopicCompletedAt, validGuestTopics)
    const mergedTimestamps = sanitizeTimestamps(existingTimestamps, mergedTopics)
    for (const [id, iso] of Object.entries(cleanGuestTs)) {
      if (!mergedTimestamps[id] || Date.parse(iso) < Date.parse(mergedTimestamps[id])) {
        mergedTimestamps[id] = iso
      }
    }

    // Notes: keep existing server note if present; otherwise adopt guest note
    const mergedNotes = { ...cleanGuestNotes, ...sanitizeNotes(doc?.topicNotes) }

    // Bookmarks: union
    const mergedBookmarks = sanitizeBookmarks([
      ...(doc?.bookmarkedResourceUrls || []),
      ...cleanGuestBookmarks,
    ])

    // Phase projects: keep existing server project if present; otherwise adopt guest project
    const mergedProjects = {
      ...cleanGuestProjects,
      ...sanitizePhaseProjects(doc?.phaseProjects),
    }

    const mergedLastVisited = sanitizeFieldId(doc?.lastVisitedFieldId) || cleanGuestFieldId

    const updated = await Progress.findOneAndUpdate(
      { userId },
      {
        userId,
        completedTopicIds: mergedTopics,
        topicCompletedAt: mergedTimestamps,
        topicNotes: mergedNotes,
        bookmarkedResourceUrls: mergedBookmarks,
        phaseProjects: mergedProjects,
        lastVisitedFieldId: mergedLastVisited,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    )

    return res.status(200).json({
      success: true,
      message: 'Guest progress successfully merged.',
      data: formatProgressResponse(updated),
    })
  } catch (err) {
    next(err)
  }
}

/**
 * Resets progress for user (all tracks, or a single track via `?fieldId=`).
 * Per-field reset clears completed topics, timestamps, topic notes, and phase projects for that field.
 * DELETE /api/progress
 */
export async function resetProgress(req, res, next) {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res)

    const userId = req.user.id
    const fieldId = typeof req.query.fieldId === 'string' ? req.query.fieldId.trim() : ''

    if (fieldId) {
      const phaseIds = getPhaseIdsForField(fieldId)
      if (!phaseIds) {
        return res.status(400).json({
          success: false,
          code: 'INVALID_FIELD_ID',
          message: `Unknown track fieldId: ${fieldId}`,
        })
      }

      const doc = await Progress.findOne({ userId })
      if (doc) {
        const prefixes = phaseIds.map((phaseId) => `${phaseId}:`)
        const phaseIdSet = new Set(phaseIds)

        doc.completedTopicIds = doc.completedTopicIds.filter(
          (id) => !prefixes.some((prefix) => id.startsWith(prefix))
        )

        const nextTs = {}
        for (const [id, iso] of Object.entries(serializeMap(doc.topicCompletedAt))) {
          if (!prefixes.some((prefix) => id.startsWith(prefix))) {
            nextTs[id] = iso
          }
        }
        doc.topicCompletedAt = nextTs

        const nextNotes = {}
        for (const [id, text] of Object.entries(serializeMap(doc.topicNotes))) {
          if (!prefixes.some((prefix) => id.startsWith(prefix))) {
            nextNotes[id] = text
          }
        }
        doc.topicNotes = nextNotes

        const nextProjects = {}
        for (const [pid, proj] of Object.entries(serializeMap(doc.phaseProjects))) {
          if (!phaseIdSet.has(pid)) {
            nextProjects[pid] = proj
          }
        }
        doc.phaseProjects = nextProjects

        await doc.save()
      }
    } else {
      await Progress.findOneAndUpdate(
        { userId },
        {
          completedTopicIds: [],
          topicCompletedAt: {},
          topicNotes: {},
          bookmarkedResourceUrls: [],
          phaseProjects: {},
          lastVisitedFieldId: null,
        }
      )
    }

    return res.status(200).json({
      success: true,
      message: 'Progress reset successfully.',
    })
  } catch (err) {
    next(err)
  }
}
