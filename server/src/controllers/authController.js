import { OAuth2Client } from 'google-auth-library'
import { User } from '../models/User.js'
import { isDbConnected } from '../config/db.js'
import {
  signSessionToken,
  setSessionCookie,
  clearSessionCookie,
} from '../lib/sessionToken.js'

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID)

/**
 * Verifies a Google ID token once, upserts the user in MongoDB, and exchanges it
 * for a 30-day PathForge session JWT stored in an HttpOnly cookie (and returned
 * as `sessionToken` for cross-origin browsers that block third-party cookies).
 * POST /api/auth/google
 */
export async function googleLogin(req, res, next) {
  try {
    if (!process.env.GOOGLE_CLIENT_ID) {
      return res.status(503).json({
        success: false,
        code: 'AUTH_NOT_CONFIGURED',
        message: 'Google OAuth is not configured on the server.',
      })
    }

    if (!isDbConnected()) {
      return res.status(503).json({
        success: false,
        code: 'DB_UNAVAILABLE',
        message: 'Database is currently unavailable. Please try again shortly.',
      })
    }

    const { credential } = req.body || {}
    if (!credential || typeof credential !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Missing credential (Google ID token).',
      })
    }

    let payload
    try {
      const ticket = await client.verifyIdToken({
        idToken: credential,
        audience: process.env.GOOGLE_CLIENT_ID,
      })
      payload = ticket.getPayload()
    } catch {
      return res.status(401).json({
        success: false,
        code: 'INVALID_GOOGLE_TOKEN',
        message: 'Google credential verification failed or expired.',
      })
    }

    if (!payload || !payload.sub) {
      return res.status(401).json({
        success: false,
        code: 'INVALID_GOOGLE_TOKEN',
        message: 'Invalid Google credential token.',
      })
    }

    const { sub: googleId, email, name, picture } = payload

    const dbUser = await User.findOneAndUpdate(
      { googleId },
      {
        googleId,
        email: email || '',
        name: name || 'Engineer',
        picture: picture || '',
        lastLoginAt: new Date(),
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    )

    const user = {
      id: dbUser.googleId,
      googleId: dbUser.googleId,
      email: dbUser.email,
      name: dbUser.name,
      picture: dbUser.picture,
    }

    const { token: sessionToken, expiresAt } = signSessionToken(user)
    setSessionCookie(res, sessionToken, req)

    return res.status(200).json({
      success: true,
      message: 'Authentication successful.',
      user,
      sessionToken,
      expiresAt,
    })
  } catch (err) {
    next(err)
  }
}

/**
 * Clears the HttpOnly PathForge session cookie.
 * POST /api/auth/logout
 */
export function logout(req, res) {
  clearSessionCookie(res, req)
  return res.status(200).json({
    success: true,
    message: 'Signed out successfully.',
  })
}

/**
 * Returns current authenticated user info and session expiration timestamp.
 * GET /api/auth/me
 */
export function getMe(req, res) {
  return res.status(200).json({
    success: true,
    user: req.user,
    expiresAt: req.sessionExpiresAt || null,
  })
}
