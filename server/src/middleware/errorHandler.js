/**
 * Centralized error handler middleware.
 */
export function errorHandler(err, req, res, next) {
  void next
  const rawStatus = err?.statusCode || err?.status
  const statusCode =
    Number.isInteger(rawStatus) && rawStatus >= 400 && rawStatus < 600
      ? rawStatus
      : res.statusCode && res.statusCode !== 200
        ? res.statusCode
        : 500

  const isProd = process.env.NODE_ENV === 'production'
  console.error(`[Error] ${req.method} ${req.originalUrl}:`, err?.message || err)

  const message =
    statusCode >= 500 && isProd
      ? 'An unexpected error occurred on the server.'
      : err?.message || 'An unexpected error occurred on the server.'

  res.status(statusCode).json({
    success: false,
    message,
    stack: !isProd && process.env.NODE_ENV === 'development' ? err?.stack : undefined,
  })
}

