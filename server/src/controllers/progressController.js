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
    const { completedTopicIds, lastVisitedFieldId } = req.body || {}

    const cleanTopics = Array.isArray(completedTopicIds)
      ? Array.from(new Set(completedTopicIds.filter((id) => typeof id === 'string' && id.trim())))
      : []

    const cleanLastVisited =
      typeof lastVisitedFieldId === 'string' && lastVisitedFieldId.trim()
        ? lastVisitedFieldId.trim()
        : null

    const doc = await Progress.findOneAndUpdate(
      { userId },
      {
        userId,
        completedTopicIds: cleanTopics,
        lastVisitedFieldId: cleanLastVisited,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    )

    return res.status(200).json({
      success: true,
      data: {
        completedTopicIds: doc.completedTopicIds,
        lastVisitedFieldId: doc.lastVisitedFieldId,
      },
    })
  } catch (err) {
    next(err)
  }
}

/**
 * Merges guest progress (union of completed topics) into user's account.
 * POST /api/progress/merge-guest
 */
export async function mergeGuestProgress(req, res, next) {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res)

    const userId = req.user.id
    const { guestCompletedTopicIds = [], guestLastVisitedFieldId = null } = req.body || {}

    const validGuestTopics = Array.isArray(guestCompletedTopicIds)
      ? guestCompletedTopicIds.filter((id) => typeof id === 'string' && id.trim()).map((id) => id.trim())
      : []

    const doc = await Progress.findOne({ userId })
    if (validGuestTopics.length === 0 && !guestLastVisitedFieldId) {
      return res.status(200).json({
        success: true,
        message: 'No guest topics to merge.',
        data: {
          completedTopicIds: doc?.completedTopicIds || [],
          lastVisitedFieldId: doc?.lastVisitedFieldId || null,
        },
      })
    }

    const existingTopics = new Set(doc?.completedTopicIds || [])
    for (const id of validGuestTopics) {
      existingTopics.add(id)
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
        completedTopicIds: Array.from(existingTopics),
        lastVisitedFieldId: mergedLastVisited,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    )

    return res.status(200).json({
      success: true,
      message: 'Guest progress successfully merged.',
      data: {
        completedTopicIds: updated.completedTopicIds,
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
        await doc.save()
      }
    } else {
      await Progress.findOneAndUpdate(
        { userId },
        { completedTopicIds: [], lastVisitedFieldId: null }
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
