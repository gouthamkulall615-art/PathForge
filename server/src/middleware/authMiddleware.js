import {
  SESSION_COOKIE_NAME,
  parseCookies,
  verifySessionToken,
} from '../lib/sessionToken.js'

function extractToken(req) {
  const cookies = parseCookies(req.headers.cookie)
  if (cookies[SESSION_COOKIE_NAME]) {
    return cookies[SESSION_COOKIE_NAME]
  }

  const authHeader = req.headers.authorization
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim()
    if (bearer) return bearer
  }

  return null
}

/**
 * Requires a valid PathForge session JWT (from HttpOnly cookie or Bearer header).
 */
export function requireAuth(req, res, next) {
  const token = extractToken(req)
  if (!token) {
    return res.status(401).json({
      success: false,
      code: 'AUTH_REQUIRED',
      message: 'Authentication required. Please sign in.',
    })
  }

  try {
    const session = verifySessionToken(token)
    req.user = {
      id: session.id,
      googleId: session.googleId,
      email: session.email,
      name: session.name,
      picture: session.picture,
    }
    req.sessionExpiresAt = session.expiresAt
    next()
  } catch {
    return res.status(401).json({
      success: false,
      code: 'SESSION_INVALID',
      message: 'Your session is invalid or has expired. Please sign in again.',
    })
  }
}

/**
 * Optional authentication: attaches `req.user` when a valid session JWT is present.
 */
export function optionalAuth(req, res, next) {
  const token = extractToken(req)
  if (!token) {
    req.user = null
    return next()
  }

  try {
    const session = verifySessionToken(token)
    req.user = {
      id: session.id,
      googleId: session.googleId,
      email: session.email,
      name: session.name,
      picture: session.picture,
    }
    req.sessionExpiresAt = session.expiresAt
  } catch {
    req.user = null
  }

  next()
}
