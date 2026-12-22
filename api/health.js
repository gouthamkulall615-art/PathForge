import { DB_NAME, getDb } from './_lib/mongodb.js'

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).json({ ok: false, error: 'Method not allowed.' })
  }

  try {
    const db = await getDb()
    await db.command({ ping: 1 })

    return res.status(200).json({
      ok: true,
      db: DB_NAME,
      timestamp: new Date().toISOString(),
    })
  } catch (err) {
    console.error('[api/health] Database ping failed:', err?.message || err)
    return res.status(500).json({
      ok: false,
      error: 'Database connection failed.',
    })
  }
}
