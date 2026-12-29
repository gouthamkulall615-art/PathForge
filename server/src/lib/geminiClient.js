import { GoogleGenAI } from '@google/genai'

const DEFAULT_MODEL = 'gemini-3.5-flash-lite'
const DEFAULT_TIMEOUT_MS = 35_000

let cachedClient = null
let cachedApiKey = null

export class GeminiServiceError extends Error {
  constructor(message, { statusCode = 502, code = 'GEMINI_ERROR' } = {}) {
    super(message)
    this.name = 'GeminiServiceError'
    this.statusCode = statusCode
    this.code = code
  }
}

export function getGeminiModel() {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL
}

export function isGeminiConfigured() {
  return Boolean(process.env.GEMINI_API_KEY?.trim())
}

function getClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim()
  if (!apiKey) {
    throw new GeminiServiceError('AI features are not configured on the server yet.', {
      statusCode: 503,
      code: 'AI_NOT_CONFIGURED',
    })
  }

  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: { timeout: DEFAULT_TIMEOUT_MS },
    })
    cachedApiKey = apiKey
  }

  return cachedClient
}

/**
 * Generates validated JSON using the Gemini Interactions API (`@google/genai`).
 * Shared helper for Study Brief, Topic Explainer, and Mini-Quiz generation.
 */
export async function generateStructuredJson({
  systemInstruction,
  prompt,
  schema,
  model = getGeminiModel(),
  maxOutputTokens = 1800,
  temperature = 0.4,
}) {
  const client = getClient()
  const thinkingLevel = model.includes('flash-lite') ? 'minimal' : 'low'

  let interaction
  try {
    interaction = await client.interactions.create({
      model,
      system_instruction: systemInstruction,
      input: prompt,
      store: false,
      generation_config: {
        max_output_tokens: maxOutputTokens,
        temperature,
        thinking_level: thinkingLevel,
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema,
      },
    })
  } catch (err) {
    const status = err?.status || err?.statusCode || 0
    const msg = String(err?.message || '')

    if (status === 429 || /rate limit|quota|RESOURCE_EXHAUSTED/i.test(msg)) {
      throw new GeminiServiceError('AI coach is busy right now. Please try again in a minute.', {
        statusCode: 429,
        code: 'AI_RATE_LIMITED',
      })
    }

    if (err?.name === 'AbortError' || /timeout|ETIMEDOUT|DEADLINE_EXCEEDED/i.test(msg)) {
      throw new GeminiServiceError('AI request timed out. Please try again.', {
        statusCode: 504,
        code: 'AI_TIMEOUT',
      })
    }

    console.error('[Gemini] Request failed:', status, msg.slice(0, 240))
    throw new GeminiServiceError('AI coach is temporarily unavailable.', {
      statusCode: 502,
      code: 'AI_UNAVAILABLE',
    })
  }

  const rawText = interaction?.output_text
  if (!rawText || typeof rawText !== 'string') {
    throw new GeminiServiceError('AI returned an empty response. Please try again.', {
      statusCode: 502,
      code: 'AI_BAD_OUTPUT',
    })
  }

  try {
    return JSON.parse(rawText)
  } catch {
    throw new GeminiServiceError('AI returned malformed structured output.', {
      statusCode: 502,
      code: 'AI_BAD_OUTPUT',
    })
  }
}
