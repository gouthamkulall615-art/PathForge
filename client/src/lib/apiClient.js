export const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '')

let sessionToken = null
let unauthorizedHandler = null

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'UNKNOWN' } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

export function setApiSessionToken(token) {
  sessionToken = typeof token === 'string' && token.trim() ? token.trim() : null
}

export function getApiSessionToken() {
  return sessionToken
}

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = typeof fn === 'function' ? fn : null
}

/**
 * Sends a JSON request to the PathForge Express backend with credentials included
 * (HttpOnly session cookie) plus Bearer token fallback for cross-origin browsers.
 *
 * @param {string} path - API path starting with `/api/...`
 * @param {RequestInit} [options]
 * @returns {Promise<any>}
 */
export async function apiFetch(path, options = {}) {
  const url = `${API_BASE}${path}`
  const headers = {
    ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers || {}),
  }

  if (sessionToken && !headers.Authorization) {
    headers.Authorization = `Bearer ${sessionToken}`
  }

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  })

  let data = null
  const contentType = response.headers.get('content-type') || ''
  if (contentType.includes('application/json')) {
    try {
      data = await response.json()
    } catch {
      data = null
    }
  }

  if (!response.ok) {
    const err = new ApiError(
      data?.message || `Request failed (${response.status})`,
      {
        status: response.status,
        code: data?.code || 'HTTP_ERROR',
      }
    )

    if (
      response.status === 401 &&
      !options.skipAuthHandler &&
      (err.code === 'SESSION_INVALID' || err.code === 'AUTH_REQUIRED')
    ) {
      unauthorizedHandler?.(err)
    }

    throw err
  }

  return data
}
