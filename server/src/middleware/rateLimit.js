/**
 * Lightweight in-memory fixed-window rate limiter (zero external dependencies).
 * Works behind Render/Vercel reverse proxies when `app.set('trust proxy', 1)` is enabled.
 */
export function createRateLimiter({ windowMs = 60_000, max = 60, message = 'Too many requests. Please slow down.' } = {}) {
  const buckets = new Map()

  // Periodically prune expired entries so memory stays bounded
  const cleanupTimer = setInterval(() => {
    const now = Date.now()
    for (const [key, entry] of buckets.entries()) {
      if (entry.resetAt <= now) buckets.delete(key)
    }
  }, Math.max(windowMs, 60_000))
  cleanupTimer.unref?.()

  return function rateLimit(req, res, next) {
    const key = req.ip || req.socket?.remoteAddress || 'unknown'
    const now = Date.now()
    let entry = buckets.get(key)

    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs }
      buckets.set(key, entry)
    }

    entry.count += 1
    const remaining = Math.max(0, max - entry.count)
    res.setHeader('X-RateLimit-Limit', String(max))
    res.setHeader('X-RateLimit-Remaining', String(remaining))

    if (entry.count > max) {
      const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000))
      res.setHeader('Retry-After', String(retryAfterSec))
      return res.status(429).json({
        success: false,
        code: 'RATE_LIMITED',
        message,
      })
    }

    next()
  }
}
