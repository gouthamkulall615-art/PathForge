import crypto from 'node:crypto'
import { Profile } from '../models/Profile.js'
import { isDbConnected } from '../config/db.js'
import {
  GeminiServiceError,
  generateStructuredJson,
  getGeminiModel,
  isGeminiConfigured,
} from '../lib/geminiClient.js'

const VALID_LEVELS = new Set(['beginner', 'basics', 'projects', 'professional'])
const VALID_MOTIVATIONS = new Set(['career', 'first-job', 'upgrade', 'academic', 'curiosity'])
const VALID_TIMEFRAMES = new Set(['3m', '6m', '12m', 'flexible'])
const VALID_STATUSES = new Set(['mastered', 'review', 'learn'])
const VALID_DIFFICULTIES = new Set(['Beginner', 'Intermediate', 'Stretch'])

const STUDY_BRIEF_SCHEMA = {
  type: 'object',
  properties: {
    headline: {
      type: 'string',
      description: 'One short, concrete motivating sentence tailored to the student track and level (max 120 chars).',
    },
    fitSummary: {
      type: 'string',
      description: 'Two concise sentences explaining why this pacing and phase order fit the student (max 280 chars).',
    },
    weekOnePlan: {
      type: 'array',
      description: 'Three to four concrete, actionable Week 1 study tasks.',
      minItems: 3,
      maxItems: 4,
      items: { type: 'string' },
    },
    projectIdeas: {
      type: 'array',
      description: 'Exactly two realistic portfolio project ideas matching the track and level.',
      minItems: 2,
      maxItems: 2,
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          summary: { type: 'string' },
          difficulty: { type: 'string', enum: ['Beginner', 'Intermediate', 'Stretch'] },
          deliverable: { type: 'string' },
        },
        required: ['title', 'summary', 'difficulty', 'deliverable'],
      },
    },
    pacingTip: {
      type: 'string',
      description: 'One practical scheduling or consistency tip based on their weekly hours and timeframe (max 200 chars).',
    },
  },
  required: ['headline', 'fitSummary', 'weekOnePlan', 'projectIdeas', 'pacingTip'],
}

function cleanStr(value, maxLen = 120) {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, maxLen) : ''
}

function sanitizeBriefRequest(body) {
  const src = body && typeof body === 'object' ? body : {}
  const trackName = cleanStr(src.trackName, 60)
  const trackId = cleanStr(src.trackId, 32)
  if (!trackName || !trackId) {
    return { error: 'Missing trackId or trackName.' }
  }

  const level = VALID_LEVELS.has(src.level) ? src.level : 'beginner'
  const motivation = VALID_MOTIVATIONS.has(src.motivation) ? src.motivation : 'first-job'
  const targetTimeframe = VALID_TIMEFRAMES.has(src.targetTimeframe) ? src.targetTimeframe : '6m'
  const hoursRaw = Number(src.hoursPerWeek)
  const hoursPerWeek = Number.isFinite(hoursRaw) ? Math.min(Math.max(Math.round(hoursRaw), 1), 60) : 8
  const weeksRaw = Number(src.totalWeeks)
  const totalWeeks = Number.isFinite(weeksRaw) ? Math.min(Math.max(Math.round(weeksRaw), 0), 200) : 0
  const hoursTotalRaw = Number(src.totalHours)
  const totalHours = Number.isFinite(hoursTotalRaw) ? Math.min(Math.max(Math.round(hoursTotalRaw), 0), 5000) : 0
  const fitsTimeframe = typeof src.fitsTimeframe === 'boolean' ? src.fitsTimeframe : true
  const secondaryTrackName = cleanStr(src.secondaryTrackName, 60) || null

  const phases = Array.isArray(src.phases)
    ? src.phases
        .slice(0, 10)
        .map((p) => {
          const name = cleanStr(p?.name, 80)
          if (!name) return null
          return {
            name,
            status: VALID_STATUSES.has(p?.status) ? p.status : 'learn',
            hours: Number.isFinite(Number(p?.hours)) ? Math.min(Math.max(Math.round(Number(p.hours)), 0), 500) : 0,
          }
        })
        .filter(Boolean)
    : []

  if (phases.length === 0) {
    return { error: 'At least one roadmap phase is required.' }
  }

  const firstPhaseTopics = Array.isArray(src.firstPhaseTopics)
    ? src.firstPhaseTopics.slice(0, 6).map((t) => cleanStr(t, 70)).filter(Boolean)
    : []

  const summary = {
    trackId,
    trackName,
    secondaryTrackName,
    level,
    motivation,
    hoursPerWeek,
    targetTimeframe,
    totalWeeks,
    totalHours,
    fitsTimeframe,
    phases,
    firstPhaseTopics,
  }

  const briefHash = crypto
    .createHash('sha256')
    .update(JSON.stringify(summary))
    .digest('hex')
    .slice(0, 20)

  return { summary, briefHash }
}

function validateBriefOutput(raw) {
  if (!raw || typeof raw !== 'object') {
    throw new GeminiServiceError('AI returned an unexpected format.', {
      statusCode: 502,
      code: 'AI_BAD_OUTPUT',
    })
  }

  const headline = cleanStr(raw.headline, 160)
  const fitSummary = cleanStr(raw.fitSummary, 360)
  const pacingTip = cleanStr(raw.pacingTip, 260)

  const weekOnePlan = Array.isArray(raw.weekOnePlan)
    ? raw.weekOnePlan.slice(0, 4).map((item) => cleanStr(item, 180)).filter(Boolean)
    : []

  const projectIdeas = Array.isArray(raw.projectIdeas)
    ? raw.projectIdeas
        .slice(0, 2)
        .map((proj) => {
          const title = cleanStr(proj?.title, 90)
          const summary = cleanStr(proj?.summary, 240)
          const deliverable = cleanStr(proj?.deliverable, 140)
          const difficulty = VALID_DIFFICULTIES.has(proj?.difficulty) ? proj.difficulty : 'Beginner'
          if (!title || !summary) return null
          return { title, summary, difficulty, deliverable: deliverable || 'Working GitHub repo + live demo' }
        })
        .filter(Boolean)
    : []

  if (!headline || !fitSummary || weekOnePlan.length < 2 || projectIdeas.length < 1) {
    throw new GeminiServiceError('AI study brief was incomplete. Please try again.', {
      statusCode: 502,
      code: 'AI_BAD_OUTPUT',
    })
  }

  return {
    headline,
    fitSummary,
    weekOnePlan,
    projectIdeas,
    pacingTip: pacingTip || 'Keep consistent weekly blocks and mark topics done as you ship small demos.',
    generatedAt: new Date().toISOString(),
  }
}

/**
 * Reports whether Gemini AI features are configured on this server (never leaks keys).
 * GET /api/ai/status
 */
export function getAiStatus(req, res) {
  return res.status(200).json({
    success: true,
    configured: isGeminiConfigured(),
    model: isGeminiConfigured() ? getGeminiModel() : null,
  })
}

/**
 * Generates (or serves cached) personalized Study Brief & Portfolio Project Ideas.
 * POST /api/ai/study-brief
 */
export async function generateStudyBrief(req, res, next) {
  try {
    const forceRefresh = Boolean(req.body?.forceRefresh)
    const { summary, briefHash, error } = sanitizeBriefRequest(req.body)
    if (error) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_REQUEST',
        message: error,
      })
    }

    // Serve cached brief from MongoDB for signed-in users when summary hasn't changed
    if (!forceRefresh && req.user?.id && isDbConnected()) {
      const profileDoc = await Profile.findOne(
        { userId: req.user.id },
        { aiBrief: 1, aiBriefHash: 1 }
      ).lean()
      if (profileDoc?.aiBrief && profileDoc?.aiBriefHash === briefHash) {
        return res.status(200).json({
          success: true,
          cached: true,
          briefHash,
          brief: profileDoc.aiBrief,
        })
      }
    }

    if (!isGeminiConfigured()) {
      return res.status(503).json({
        success: false,
        code: 'AI_NOT_CONFIGURED',
        message: 'AI coach is not configured on the server yet.',
      })
    }

    const systemInstruction = [
      'You are PathForge Study Coach helping 1st- and 2nd-year engineering students.',
      'Be grounded, practical, concise, and encouraging without hype, buzzwords, or emojis.',
      'NEVER invent or include any URLs, course names with fake links, prices, or citations.',
      'NEVER change the phase statuses or estimated hours provided by the user summary.',
      'Return strictly valid JSON matching the requested schema.',
    ].join(' ')

    const phaseLines = summary.phases
      .map((p) => `- ${p.name}: ${p.status} (${p.hours}h)`)
      .join('\n')

    const prompt = [
      `Primary Track: ${summary.trackName}`,
      summary.secondaryTrackName ? `Secondary Track: ${summary.secondaryTrackName}` : null,
      `Self-reported level: ${summary.level}`,
      `Goal/motivation: ${summary.motivation}`,
      `Study time: ${summary.hoursPerWeek} hours/week`,
      `Target timeframe: ${summary.targetTimeframe}`,
      `Estimated total: ${summary.totalHours} hours across ${summary.totalWeeks} weeks (fits target: ${summary.fitsTimeframe ? 'yes' : 'no'})`,
      `Phase breakdown:\n${phaseLines}`,
      summary.firstPhaseTopics.length > 0
        ? `First actionable phase topics: ${summary.firstPhaseTopics.join(', ')}`
        : null,
      'Write a crisp Week 1 plan and 2 realistic portfolio project ideas tailored to this exact summary.',
    ]
      .filter(Boolean)
      .join('\n')

    const rawOutput = await generateStructuredJson({
      systemInstruction,
      prompt,
      schema: STUDY_BRIEF_SCHEMA,
      maxOutputTokens: 1800,
      temperature: 0.4,
    })

    const brief = validateBriefOutput(rawOutput)

    // Persist cache on authenticated user's profile (non-fatal if DB write hiccups)
    if (req.user?.id && isDbConnected()) {
      try {
        await Profile.findOneAndUpdate(
          { userId: req.user.id },
          { $set: { aiBrief: brief, aiBriefHash: briefHash } }
        )
      } catch (cacheErr) {
        console.warn('[AI] Failed to cache study brief on profile:', cacheErr.message)
      }
    }

    return res.status(200).json({
      success: true,
      cached: false,
      briefHash,
      brief,
    })
  } catch (err) {
    if (err instanceof GeminiServiceError) {
      return res.status(err.statusCode).json({
        success: false,
        code: err.code,
        message: err.message,
      })
    }
    next(err)
  }
}
