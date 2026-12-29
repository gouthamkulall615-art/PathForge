import { Profile } from '../models/Profile.js'
import { isDbConnected } from '../config/db.js'

const MAX_ANSWERS_BYTES = 32 * 1024
const MAX_ROADMAP_BYTES = 128 * 1024

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function sendDbUnavailable(res) {
  return res.status(503).json({
    success: false,
    code: 'DB_UNAVAILABLE',
    message: 'Database is currently unavailable. Please try again shortly.',
  })
}

/**
 * Loads user quiz profile & generated roadmap.
 * GET /api/profile
 */
export async function getProfile(req, res, next) {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res)

    const userId = req.user.id
    const doc = await Profile.findOne({ userId })
    return res.status(200).json({
      success: true,
      data: doc
        ? {
            answers: doc.answers,
            generatedRoadmap: doc.generatedRoadmap,
            aiBrief: doc.aiBrief || null,
            completedAt: doc.completedAt,
          }
        : null,
    })
  } catch (err) {
    next(err)
  }
}

/**
 * Saves or updates onboarding quiz profile.
 * PUT /api/profile
 */
export async function saveProfile(req, res, next) {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res)

    const userId = req.user.id
    const { answers, generatedRoadmap, completedAt } = req.body || {}

    if (answers !== undefined && !isPlainObject(answers)) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_PROFILE',
        message: 'Profile answers must be a JSON object.',
      })
    }

    if (generatedRoadmap !== undefined && generatedRoadmap !== null && !isPlainObject(generatedRoadmap)) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_PROFILE',
        message: 'Generated roadmap must be a JSON object or null.',
      })
    }

    const cleanAnswers = answers || {}
    const cleanRoadmap = generatedRoadmap || null

    if (
      Buffer.byteLength(JSON.stringify(cleanAnswers), 'utf8') > MAX_ANSWERS_BYTES ||
      (cleanRoadmap && Buffer.byteLength(JSON.stringify(cleanRoadmap), 'utf8') > MAX_ROADMAP_BYTES)
    ) {
      return res.status(413).json({
        success: false,
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Profile payload exceeds maximum allowed size.',
      })
    }

    let cleanCompletedAt = new Date()
    if (completedAt !== undefined && completedAt !== null) {
      const parsedMs = typeof completedAt === 'string' || typeof completedAt === 'number'
        ? Date.parse(String(completedAt))
        : NaN
      if (!Number.isFinite(parsedMs) || parsedMs < Date.UTC(2020, 0, 1) || parsedMs > Date.now() + 86_400_000) {
        return res.status(400).json({
          success: false,
          code: 'INVALID_PROFILE',
          message: 'Invalid completedAt timestamp.',
        })
      }
      cleanCompletedAt = new Date(parsedMs)
    }

    const doc = await Profile.findOneAndUpdate(
      { userId },
      {
        userId,
        answers: cleanAnswers,
        generatedRoadmap: cleanRoadmap,
        completedAt: cleanCompletedAt,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    )

    return res.status(200).json({
      success: true,
      data: {
        answers: doc.answers,
        generatedRoadmap: doc.generatedRoadmap,
        completedAt: doc.completedAt,
      },
    })
  } catch (err) {
    next(err)
  }
}

/**
 * Clears user quiz profile (for retaking).
 * DELETE /api/profile
 */
export async function clearProfile(req, res, next) {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res)

    const userId = req.user.id
    await Profile.findOneAndDelete({ userId })

    return res.status(200).json({
      success: true,
      message: 'Profile cleared successfully.',
    })
  } catch (err) {
    next(err)
  }
}
