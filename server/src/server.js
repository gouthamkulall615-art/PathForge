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
import { errorHandler } from './middleware/errorHandler.js'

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
      return callback(new Error(`Origin not allowed by CORS: ${origin}`))
    },
    credentials: true,
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
)
app.use(express.json({ limit: '2mb' }))

// Request Logging in development
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'))
}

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
app.use('/api/auth', authRoutes)
app.use('/api/progress', progressRoutes)
app.use('/api/profile', profileRoutes)
app.use('/api/uiprefs', uiPrefsRoutes)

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

