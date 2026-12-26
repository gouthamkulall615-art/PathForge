import { Progress } from '../models/Progress.js'
import { isDbConnected } from '../config/db.js'
import { getPhaseIdsForField } from '../config/fieldPhases.js'

function sendDbUnavailable(res) {
  return res.status(503).json({
    success: false,
    code: 'DB_UNAVAILABLE',
    message: 'Database is currently unavailable. Please try again shortly.',
  })
}

function serializeTimestamps(value) {
  if (!value) return {}
  if (value instanceof Map) {
    return Object.fromEntries(value.entries())
  }
  if (typeof value === 'object') {
    return { ...value }
  }
  return {}
}

function sanitizeTimestamps(raw, allowedTopicIds) {
  const out = {}
  if (!raw || typeof raw !== 'object') return out
  const allowedSet = allowedTopicIds ? new Set(allowedTopicIds) : null

  const entries = raw instanceof Map ? raw.entries() : Object.entries(raw)
  for (const [key, val] of entries) {
    if (typeof key !== 'string' || !key.trim()) continue
    if (allowedSet && !allowedSet.has(key)) continue
    if (typeof val !== 'string') continue
    const ms = Date.parse(val)
    if (!Number.isFinite(ms)) continue
    out[key] = new Date(ms).toISOString()
  }
  return out
}

/**
 * Loads progress for the authenticated user.
 * GET /api/progress
 */
export async function getProgress(req, res, next) {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res)

    const userId = req.user.id
    const doc = await Progress.findOne({ userId })
    return res.status(200).json({
      success: true,
      data: {
        completedTopicIds: doc?.completedTopicIds || [],
        topicCompletedAt: serializeTimestamps(doc?.topicCompletedAt),
        lastVisitedFieldId: doc?.lastVisitedFieldId || null,
      },
    })
  } catch (err) {
    next(err)
  }
}

/**
 * Saves progress for the authenticated user.
 * PUT /api/progress
 */
export async function saveProgress(req, res, next) {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res)

    const userId = req.user.id
    const { completedTopicIds, topicCompletedAt, lastVisitedFieldId } = req.body || {}

    const cleanTopics = Array.isArray(completedTopicIds)
      ? Array.from(new Set(completedTopicIds.filter((id) => typeof id === 'string' && id.trim())))
      : []

    const cleanTimestamps = sanitizeTimestamps(topicCompletedAt, cleanTopics)

    const cleanLastVisited =
      typeof lastVisitedFieldId === 'string' && lastVisitedFieldId.trim()
        ? lastVisitedFieldId.trim()
        : null

    const doc = await Progress.findOneAndUpdate(
      { userId },
      {
        userId,
        completedTopicIds: cleanTopics,
        topicCompletedAt: cleanTimestamps,
        lastVisitedFieldId: cleanLastVisited,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    )

    return res.status(200).json({
      success: true,
      data: {
        completedTopicIds: doc.completedTopicIds,
        topicCompletedAt: serializeTimestamps(doc.topicCompletedAt),
        lastVisitedFieldId: doc.lastVisitedFieldId,
      },
    })
  } catch (err) {
    next(err)
  }
}

/**
 * Merges guest progress (union of completed topics + earliest completion timestamp) into user's account.
 * POST /api/progress/merge-guest
 */
export async function mergeGuestProgress(req, res, next) {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res)

    const userId = req.user.id
    const {
      guestCompletedTopicIds = [],
      guestTopicCompletedAt = {},
      guestLastVisitedFieldId = null,
    } = req.body || {}

    const validGuestTopics = Array.isArray(guestCompletedTopicIds)
      ? guestCompletedTopicIds.filter((id) => typeof id === 'string' && id.trim()).map((id) => id.trim())
      : []

    const doc = await Progress.findOne({ userId })
    const existingTopics = new Set(doc?.completedTopicIds || [])
    const existingTimestamps = serializeTimestamps(doc?.topicCompletedAt)

    if (validGuestTopics.length === 0 && !guestLastVisitedFieldId) {
      return res.status(200).json({
        success: true,
        message: 'No guest topics to merge.',
        data: {
          completedTopicIds: doc?.completedTopicIds || [],
          topicCompletedAt: existingTimestamps,
          lastVisitedFieldId: doc?.lastVisitedFieldId || null,
        },
      })
    }

    for (const id of validGuestTopics) {
      existingTopics.add(id)
    }

    const mergedTopics = Array.from(existingTopics)
    const cleanGuestTs = sanitizeTimestamps(guestTopicCompletedAt, validGuestTopics)
    const mergedTimestamps = sanitizeTimestamps(existingTimestamps, mergedTopics)

    for (const [id, iso] of Object.entries(cleanGuestTs)) {
      if (!mergedTimestamps[id] || Date.parse(iso) < Date.parse(mergedTimestamps[id])) {
        mergedTimestamps[id] = iso
      }
    }

    const mergedLastVisited =
      doc?.lastVisitedFieldId ||
      (typeof guestLastVisitedFieldId === 'string' && guestLastVisitedFieldId.trim()
        ? guestLastVisitedFieldId.trim()
        : null)

    const updated = await Progress.findOneAndUpdate(
      { userId },
      {
        userId,
        completedTopicIds: mergedTopics,
        topicCompletedAt: mergedTimestamps,
        lastVisitedFieldId: mergedLastVisited,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    )

    return res.status(200).json({
      success: true,
      message: 'Guest progress successfully merged.',
      data: {
        completedTopicIds: updated.completedTopicIds,
        topicCompletedAt: serializeTimestamps(updated.topicCompletedAt),
        lastVisitedFieldId: updated.lastVisitedFieldId,
      },
    })
  } catch (err) {
    next(err)
  }
}

/**
 * Resets progress for user (all tracks, or a single track via `?fieldId=`).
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
        doc.completedTopicIds = doc.completedTopicIds.filter(
          (id) => !prefixes.some((prefix) => id.startsWith(prefix))
        )
        const nextTs = {}
        for (const [id, iso] of Object.entries(serializeTimestamps(doc.topicCompletedAt))) {
          if (!prefixes.some((prefix) => id.startsWith(prefix))) {
            nextTs[id] = iso
          }
        }
        doc.topicCompletedAt = nextTs
        await doc.save()
      }
    } else {
      await Progress.findOneAndUpdate(
        { userId },
        { completedTopicIds: [], topicCompletedAt: {}, lastVisitedFieldId: null }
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
