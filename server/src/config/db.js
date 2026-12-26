import mongoose from 'mongoose'

let isConnected = false
let listenersAttached = false

function redactMongoUri(uri) {
  return String(uri || '').replace(/(\/\/[^:/?#]+):([^@/?#]+)@/, '$1:***@')
}

export async function connectDB() {
  const uri = process.env.MONGODB_URI?.trim()
  if (!uri) {
    throw new Error('Missing MONGODB_URI environment variable in server/.env.')
  }

  const dbName = process.env.MONGODB_DB_NAME?.trim() || 'pathforge'

  try {
    const conn = await mongoose.connect(uri, {
      dbName,
      serverSelectionTimeoutMS: 8000,
    })
    isConnected = true
    console.log(`[MongoDB] Connected successfully: ${conn.connection.host}/${conn.connection.name}`)

    if (!listenersAttached) {
      listenersAttached = true

      mongoose.connection.on('error', (err) => {
        console.error('[MongoDB] Runtime error:', err.message)
        isConnected = false
      })

      mongoose.connection.on('disconnected', () => {
        console.warn('[MongoDB] Disconnected from server')
        isConnected = false
      })

      mongoose.connection.on('reconnected', () => {
        console.log('[MongoDB] Reconnected successfully')
        isConnected = true
      })
    }

    return conn
  } catch (err) {
    isConnected = false
    console.error(`[MongoDB] Connection failed for "${redactMongoUri(uri)}".`)
    console.error(`[MongoDB] Reason: ${err?.code ? `${err.code}: ` : ''}${err?.message || err}`)
    throw err
  }
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect()
  }
  isConnected = false
}

export function isDbConnected() {
  return isConnected && mongoose.connection.readyState === 1
}
