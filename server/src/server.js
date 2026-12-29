import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import 'dotenv/config'

import { connectDB, disconnectDB, isDbConnected } from './config/db.js'
import authRoutes from './routes/authRoutes.js'
import progressRoutes from './routes/progressRoutes.js'
import profileRoutes from './routes/profileRoutes.js'
import uiPrefsRoutes from './routes/uiPrefsRoutes.js'
import aiRoutes from './routes/aiRoutes.js'
import { errorHandler } from './middleware/errorHandler.js'
import { createRateLimiter } from './middleware/rateLimit.js'

const app = express()
const PORT = process.env.PORT || 5000
const ALLOWED_ORIGINS = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean)

// Trust first proxy (Render/Railway/Nginx) so HTTPS secure cookies work reliably
app.set('trust proxy', 1)

// Global Security & Utility Middleware
app.use(helmet())
app.use(
  cors({
    origin(origin, callback) {
      // Allow same-origin / curl / server-to-server requests with no Origin header
      if (!origin) return callback(null, true)
      const normalized = origin.replace(/\/+$/, '')
      if (ALLOWED_ORIGINS.includes(normalized)) {
        return callback(null, true)
      }
      const corsErr = new Error(`Origin not allowed by CORS: ${origin}`)
      corsErr.statusCode = 403
      return callback(corsErr)
    },
    credentials: true,
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
)
app.use(express.json({ limit: '256kb' }))

// Request Logging in development only
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'))
}

// Per-IP rate limiting (higher ceiling for general API, tighter for auth)
const apiLimiter = createRateLimiter({ windowMs: 60_000, max: 120 })
const authLimiter = createRateLimiter({
  windowMs: 15 * 60_000,
  max: 40,
  message: 'Too many authentication attempts. Please try again shortly.',
})

// Health check endpoint (never exposes connection strings or secrets)
app.get('/api/health', (req, res) => {
  const connected = isDbConnected()
  res.status(connected ? 200 : 503).json({
    status: connected ? 'ok' : 'degraded',
    app: 'PathForge API',
    database: connected ? 'connected' : 'disconnected',
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  })
})

// Mount API Routes
app.use('/api/auth', authLimiter, authRoutes)
app.use('/api/progress', apiLimiter, progressRoutes)
app.use('/api/profile', apiLimiter, profileRoutes)
app.use('/api/uiprefs', apiLimiter, uiPrefsRoutes)
app.use('/api/ai', aiRoutes)

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Endpoint not found: ${req.method} ${req.originalUrl}`,
  })
})

// Central Error Handler
app.use(errorHandler)

// Start HTTP server only after MongoDB connection succeeds
let server = null

async function startServer() {
  try {
    await connectDB()
    server = app.listen(PORT, () => {
      console.log(`[PathForge Server] Listening on http://localhost:${PORT}`)
      console.log(`[PathForge Server] Accepting requests from: ${ALLOWED_ORIGINS.join(', ')}`)
    })
  } catch {
    console.error('[PathForge Server] Startup aborted because MongoDB did not connect.')
    process.exit(1)
  }
}

startServer()

// Graceful Shutdown
process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)

async function shutdown() {
  console.log('\n[PathForge Server] Shutting down gracefully...')
  try {
    if (server) {
      await new Promise((resolve) => server.close(resolve))
      console.log('[PathForge Server] HTTP server closed.')
    }
    await disconnectDB()
    console.log('[MongoDB] Connection closed.')
    process.exit(0)
  } catch (err) {
    console.error('[PathForge Server] Error during shutdown:', err.message)
    process.exit(1)
  }
}

export default app

