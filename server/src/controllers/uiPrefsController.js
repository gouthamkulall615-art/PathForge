import { UiPrefs } from '../models/UiPrefs.js'
import { isDbConnected } from '../config/db.js'

const VALID_LANG_FILTERS = new Set(['all', 'en', 'hi'])

function sendDbUnavailable(res) {
  return res.status(503).json({
    success: false,
    code: 'DB_UNAVAILABLE',
    message: 'Database is currently unavailable. Please try again shortly.',
  })
}

/**
 * Loads UI preferences for the authenticated user.
 * GET /api/uiprefs
 */
export async function getUiPrefs(req, res, next) {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res)

    const userId = req.user.id
    const doc = await UiPrefs.findOne({ userId })
    return res.status(200).json({
      success: true,
      data: {
        viewMode: doc?.viewMode || 'map',
        focusMode: typeof doc?.focusMode === 'boolean' ? doc.focusMode : true,
        langFilter: VALID_LANG_FILTERS.has(doc?.langFilter) ? doc.langFilter : 'all',
      },
    })
  } catch (err) {
    next(err)
  }
}

/**
 * Saves UI preferences for the authenticated user.
 * PUT /api/uiprefs
 */
export async function saveUiPrefs(req, res, next) {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res)

    const userId = req.user.id
    const { viewMode, focusMode, langFilter } = req.body || {}

    const update = {}
    if (viewMode === 'map' || viewMode === 'list') update.viewMode = viewMode
    if (typeof focusMode === 'boolean') update.focusMode = focusMode
    if (VALID_LANG_FILTERS.has(langFilter)) update.langFilter = langFilter

    const doc = await UiPrefs.findOneAndUpdate(
      { userId },
      { userId, ...update },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    )

    return res.status(200).json({
      success: true,
      data: {
        viewMode: doc.viewMode,
        focusMode: doc.focusMode,
        langFilter: VALID_LANG_FILTERS.has(doc.langFilter) ? doc.langFilter : 'all',
      },
    })
  } catch (err) {
    next(err)
  }
}
