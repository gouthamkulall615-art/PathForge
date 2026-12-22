import { MongoClient } from 'mongodb'

export const DB_NAME = 'pathforge'

// Cache the client promise across warm Vercel serverless invocations.
const globalCache = globalThis._pathforgeMongo || { client: null, promise: null }
globalThis._pathforgeMongo = globalCache

export async function getClient() {
  const uri = process.env.MONGODB_URI

  if (!uri || !uri.trim()) {
    throw new Error('Missing MONGODB_URI environment variable.')
  }

  if (!/^mongodb(\+srv)?:\/\//.test(uri.trim())) {
    throw new Error('MONGODB_URI must start with mongodb:// or mongodb+srv://.')
  }

  if (globalCache.client) {
    return globalCache.client
  }

  if (!globalCache.promise) {
    const client = new MongoClient(uri.trim(), {
      maxPoolSize: 5,
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000,
    })

    globalCache.promise = client
      .connect()
      .then((connected) => {
        globalCache.client = connected
        return connected
      })
      .catch((err) => {
        // Clear failed promise so future invocations can retry.
        globalCache.promise = null
        globalCache.client = null
        throw err
      })
  }

  return globalCache.promise
}

export async function getDb() {
  const client = await getClient()
  return client.db(DB_NAME)
}
