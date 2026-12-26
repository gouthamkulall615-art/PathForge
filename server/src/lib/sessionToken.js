import crypto from 'node:crypto'

export const SESSION_COOKIE_NAME = 'pathforge_session'
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000 // 30 days
const ISSUER = 'pathforge'

let cachedSecret = null

function getJwtSecret() {
  if (cachedSecret) return cachedSecret

  const envSecret = process.env.JWT_SECRET?.trim()
  if (envSecret && envSecret.length >= 16) {
    cachedSecret = envSecret
    return cachedSecret
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('Missing or weak JWT_SECRET environment variable (min 16 chars required in production).')
  }

  console.warn(
    '[PathForge Auth] JWT_SECRET is missing or shorter than 16 chars — using an ephemeral dev secret (sessions reset on server restart).'
  )
  cachedSecret = crypto.randomBytes(32).toString('hex')
  return cachedSecret
}

function base64UrlEncode(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '')
}

function base64UrlDecode(str) {
  const normalized = str.replace(/-/g, '+').replace(/_/g, '/')
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4)
  return Buffer.from(padded, 'base64').toString('utf8')
}

function signHmac(data, secret) {
  return base64UrlEncode(crypto.createHmac('sha256', secret).update(data).digest())
}

/**
 * Signs a PathForge HS256 session JWT with a 30-day lifetime.
 * @param {{ id: string, email?: string, name?: string, picture?: string }} user
 * @returns {{ token: string, expiresAt: number }}
 */
export function signSessionToken(user) {
  const nowSec = Math.floor(Date.now() / 1000)
  const expSec = nowSec + Math.floor(SESSION_TTL_MS / 1000)

  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const payload = base64UrlEncode(
    JSON.stringify({
      iss: ISSUER,
      sub: user.id,
      email: user.email || '',
      name: user.name || 'Engineer',
      picture: user.picture || '',
      iat: nowSec,
      exp: expSec,
    })
  )

  const signingInput = `${header}.${payload}`
  const signature = signHmac(signingInput, getJwtSecret())

  return {
    token: `${signingInput}.${signature}`,
    expiresAt: expSec * 1000,
  }
}

/**
 * Verifies a PathForge HS256 session JWT using timing-safe signature comparison.
 * Throws if invalid, tampered, wrong issuer, or expired.
 * @param {string} token
 * @returns {{ id: string, googleId: string, email: string, name: string, picture: string, expiresAt: number }}
 */
export function verifySessionToken(token) {
  if (typeof token !== 'string') {
    throw new Error('Token must be a string.')
  }

  const parts = token.split('.')
  if (parts.length !== 3) {
    throw new Error('Malformed session token.')
  }

  const [headerB64, payloadB64, signatureB64] = parts
  const header = JSON.parse(base64UrlDecode(headerB64))
  if (header?.alg !== 'HS256') {
    throw new Error('Unsupported token algorithm.')
  }

  const expectedSig = signHmac(`${headerB64}.${payloadB64}`, getJwtSecret())
  const actualBuf = Buffer.from(signatureB64)
  const expectedBuf = Buffer.from(expectedSig)

  if (actualBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(actualBuf, expectedBuf)) {
    throw new Error('Invalid token signature.')
  }

  const payload = JSON.parse(base64UrlDecode(payloadB64))
  const nowSec = Math.floor(Date.now() / 1000)

  if (!payload || payload.iss !== ISSUER || typeof payload.sub !== 'string' || !payload.sub) {
    throw new Error('Invalid token claims.')
  }

  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) {
    throw new Error('Session token has expired.')
  }

  return {
    id: payload.sub,
    googleId: payload.sub,
    email: payload.email || '',
    name: payload.name || 'Engineer',
    picture: payload.picture || '',
    expiresAt: payload.exp * 1000,
  }
}

/**
 * Minimal cookie parser — avoids an extra dependency just to read the session cookie.
 * @param {string|undefined} cookieHeader
 * @returns {Record<string, string>}
 */
export function parseCookies(cookieHeader) {
  const result = {}
  if (!cookieHeader || typeof cookieHeader !== 'string') return result

  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=')
    if (idx === -1) continue
    const key = part.slice(0, idx).trim()
    const value = part.slice(idx + 1).trim()
    if (!key) continue
    try {
      result[key] = decodeURIComponent(value)
    } catch {
      result[key] = value
    }
  }
  return result
}

function buildCookieOptions(req, maxAge) {
  const isProd = process.env.NODE_ENV === 'production'
  const isHttps =
    req?.secure ||
    String(req?.headers?.['x-forwarded-proto'] || '').split(',')[0].trim() === 'https'

  // Determine whether the frontend origin differs from this server's host in prod.
  const origin = req?.headers?.origin
  let isCrossOrigin = false
  if (origin && req?.headers?.host) {
    try {
      isCrossOrigin = new URL(origin).host !== req.headers.host
    } catch {
      isCrossOrigin = false
    }
  }

  const secure = isProd || isHttps
  const sameSite = isCrossOrigin && secure ? 'None' : 'Lax'

  return {
    httpOnly: true,
    secure,
    sameSite,
    path: '/',
    maxAge,
  }
}

export function setSessionCookie(res, token, req) {
  res.cookie(SESSION_COOKIE_NAME, token, buildCookieOptions(req, SESSION_TTL_MS))
}

export function clearSessionCookie(res, req) {
  const { maxAge: _unused, ...options } = buildCookieOptions(req, 0)
  void _unused
  res.clearCookie(SESSION_COOKIE_NAME, options)
}
