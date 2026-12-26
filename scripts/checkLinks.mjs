/**
 * scripts/checkLinks.mjs
 *
 * Standalone, zero-dependency link-health checker for PathForge's `client/src/data/fields.js`.
 * Checks every free resource URL and paid course URL across all 10 tracks:
 * - YouTube videos & playlists via YouTube's official oEmbed API (catches private/deleted
 *   videos that still return HTTP 200 on youtube.com/watch).
 * - External docs, sites, and YouTube @handles via HEAD (falling back to GET).
 * - Classifies Cloudflare/bot-protected 403/429/503 responses as WARN to avoid false alarms.
 *
 * Usage:
 *   node scripts/checkLinks.mjs
 *   node scripts/checkLinks.mjs --track frontend --limit 10
 *   node scripts/checkLinks.mjs --out link-report.md --json link-report.json
 *   node scripts/checkLinks.mjs --fail-on-broken
 */

import fs from 'node:fs/promises'
import path from 'node:path'
import { FIELDS } from '../client/src/data/fields.js'

const USER_AGENT =
  'Mozilla/5.0 (compatible; PathForgeLinkChecker/1.0; +https://github.com/gouthamkulall615-art/PathForge)'
const REQUEST_TIMEOUT_MS = 10000
const CONCURRENCY = 6
const POLITE_DELAY_MS = 100

const BOT_PROTECTED_HOSTS = [
  'udemy.com',
  'coursera.org',
  'linkedin.com',
  'x.com',
  'twitter.com',
  'reddit.com',
  'medium.com',
  'frontendmasters.com',
  'pluralsight.com',
]

function parseArgs(argv) {
  const args = {
    out: null,
    json: null,
    limit: null,
    track: null,
    failOnBroken: false,
  }
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i]
    if (token === '--out' && argv[i + 1]) {
      args.out = argv[++i]
    } else if (token === '--json' && argv[i + 1]) {
      args.json = argv[++i]
    } else if (token === '--limit' && argv[i + 1]) {
      const n = Number(argv[++i])
      if (Number.isFinite(n) && n > 0) args.limit = Math.floor(n)
    } else if (token === '--track' && argv[i + 1]) {
      args.track = argv[++i].trim()
    } else if (token === '--fail-on-broken') {
      args.failOnBroken = true
    }
  }
  return args
}

function collectEntries(fields, trackFilter = null) {
  const entries = []
  for (const field of fields) {
    if (trackFilter && field.id !== trackFilter) continue

    for (const phase of field.phases || []) {
      for (const r of phase.resources || []) {
        if (!r?.url) continue
        entries.push({
          fieldId: field.id,
          fieldName: field.name,
          phaseId: phase.id,
          phaseLabel: phase.label,
          label: r.label || r.url,
          kind: r.type || 'resource',
          source: 'free',
          url: String(r.url).trim(),
        })
      }
    }

    for (const course of field.paidCourses || []) {
      if (!course?.url) continue
      entries.push({
        fieldId: field.id,
        fieldName: field.name,
        phaseId: 'paid',
        phaseLabel: 'Paid course',
        label: `${course.title || 'Course'}${course.platform ? ` (${course.platform})` : ''}`,
        kind: 'paid',
        source: 'paid',
        url: String(course.url).trim(),
      })
    }
  }
  return entries
}

function getYouTubeTarget(urlStr) {
  try {
    const parsed = new URL(urlStr)
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase()
    if (host === 'youtu.be') {
      const id = parsed.pathname.slice(1).split('/')[0]
      if (id) return { kind: 'video', canonicalUrl: `https://www.youtube.com/watch?v=${id}` }
    }
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (parsed.pathname === '/watch' && parsed.searchParams.get('v')) {
        return {
          kind: 'video',
          canonicalUrl: `https://www.youtube.com/watch?v=${parsed.searchParams.get('v')}`,
        }
      }
      if (parsed.pathname === '/playlist' && parsed.searchParams.get('list')) {
        return {
          kind: 'playlist',
          canonicalUrl: `https://www.youtube.com/playlist?list=${parsed.searchParams.get('list')}`,
        }
      }
    }
  } catch {
    return null
  }
  return null
}

function isBotProtectedHost(urlStr) {
  try {
    const host = new URL(urlStr).hostname.replace(/^www\./, '').toLowerCase()
    return BOT_PROTECTED_HOSTS.some((h) => host === h || host.endsWith(`.${h}`))
  } catch {
    return false
  }
}

async function fetchWithTimeout(url, options = {}) {
  return fetch(url, {
    ...options,
    redirect: 'follow',
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'text/html,application/json;q=0.9,*/*;q=0.8',
      ...(options.headers || {}),
    },
  })
}

async function checkYouTubeOEmbed(target) {
  const endpoint = `https://www.youtube.com/oembed?url=${encodeURIComponent(target.canonicalUrl)}&format=json`
  const res = await fetchWithTimeout(endpoint, { method: 'GET' })

  if (res.status === 200) {
    let data = null
    try {
      data = await res.json()
    } catch {
      data = null
    }
    return {
      status: 'ok',
      httpStatus: 200,
      reason: 'oEmbed OK',
      meta: data ? `${data.title || ''} — ${data.author_name || ''}`.trim() : '',
    }
  }

  if (res.status === 404 || res.status === 401) {
    return {
      status: 'broken',
      httpStatus: res.status,
      reason: `YouTube ${target.kind} unavailable, private, or deleted (oEmbed ${res.status})`,
    }
  }

  if (res.status === 400 && target.kind === 'playlist') {
    // Some valid YouTube playlists aren't supported by oEmbed; fall back to HTTP check
    return null
  }

  if (res.status === 403 || res.status === 429 || res.status >= 500) {
    return {
      status: 'warn',
      httpStatus: res.status,
      reason: `YouTube oEmbed returned ${res.status} (may be rate-limited or transient)`,
    }
  }

  return {
    status: 'warn',
    httpStatus: res.status,
    reason: `Unexpected YouTube oEmbed status ${res.status}`,
  }
}

async function checkHttpUrl(url) {
  let res
  try {
    res = await fetchWithTimeout(url, { method: 'HEAD' })
    res.body?.cancel?.()
  } catch {
    res = null
  }

  // Fallback to GET if HEAD failed, returned 400/403/405/501, or server closed connection
  if (!res || [400, 403, 405, 501].includes(res.status)) {
    res = await fetchWithTimeout(url, { method: 'GET' })
    res.body?.cancel?.()
  }

  if (res.status >= 200 && res.status < 400) {
    return { status: 'ok', httpStatus: res.status, reason: `HTTP ${res.status}` }
  }

  if (res.status === 404 || res.status === 410) {
    return { status: 'broken', httpStatus: res.status, reason: `HTTP ${res.status} (not found)` }
  }

  if (res.status === 403 || res.status === 429 || res.status === 503) {
    const suffix = isBotProtectedHost(url) ? ' (likely bot/Cloudflare protection)' : ''
    return { status: 'warn', httpStatus: res.status, reason: `HTTP ${res.status}${suffix}` }
  }

  return { status: 'warn', httpStatus: res.status, reason: `HTTP ${res.status}` }
}

async function checkSingleUrl(url) {
  let parsed
  try {
    parsed = new URL(url)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { status: 'broken', httpStatus: 0, reason: `Unsupported protocol: ${parsed.protocol}` }
    }
  } catch {
    return { status: 'broken', httpStatus: 0, reason: 'Malformed URL' }
  }

  const attempt = async () => {
    const ytTarget = getYouTubeTarget(url)
    if (ytTarget) {
      const oembedResult = await checkYouTubeOEmbed(ytTarget)
      if (oembedResult) return oembedResult
    }
    return checkHttpUrl(url)
  }

  try {
    const first = await attempt()
    if (first.status === 'warn' && first.httpStatus >= 500) {
      await sleep(300)
      return await attempt()
    }
    return first
  } catch (err) {
    const code = err?.cause?.code || err?.code || ''
    if (code === 'ENOTFOUND' || code === 'ERR_INVALID_URL') {
      return { status: 'broken', httpStatus: 0, reason: `DNS / invalid host (${code})` }
    }
    // Single retry for transient timeouts / resets
    try {
      await sleep(300)
      return await attempt()
    } catch (retryErr) {
      const retryCode = retryErr?.cause?.code || retryErr?.code || retryErr?.name || 'NETWORK_ERROR'
      return {
        status: 'warn',
        httpStatus: 0,
        reason: `Request failed (${retryCode}: ${retryErr?.message || 'timeout'})`,
      }
    }
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function runPool(items, concurrency, worker) {
  const results = new Array(items.length)
  let nextIdx = 0

  async function runWorker() {
    while (true) {
      const idx = nextIdx++
      if (idx >= items.length) return
      results[idx] = await worker(items[idx], idx)
      if (POLITE_DELAY_MS > 0) await sleep(POLITE_DELAY_MS)
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, items.length) }, () => runWorker())
  await Promise.all(workers)
  return results
}

function escapeCell(value) {
  return String(value || '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ')
}

function buildMarkdownReport(summary) {
  const lines = [
    '# PathForge Weekly Link Health Report',
    '',
    `Checked on **${summary.checkedAt}**`,
    '',
    '| Metric | Count |',
    '| :--- | ---: |',
    `| Unique URLs checked | ${summary.uniqueUrls} |`,
    `| Total resource references | ${summary.totalReferences} |`,
    `| OK | ${summary.okCount} |`,
    `| Warnings (403/429/timeout) | ${summary.warnCount} |`,
    `| Broken | ${summary.brokenCount} |`,
    '',
  ]

  if (summary.broken.length > 0) {
    lines.push('## Broken Links', '')
    lines.push('| Track | Phase | Label | URL | Reason |')
    lines.push('| :--- | :--- | :--- | :--- | :--- |')
    for (const item of summary.broken) {
      lines.push(
        `| \`${escapeCell(item.fieldId)}\` | ${escapeCell(item.phaseLabel)} | ${escapeCell(item.label)} | ${item.url} | ${escapeCell(item.reason)} |`
      )
    }
    lines.push('')
  } else {
    lines.push('## Broken Links', '', 'No broken links detected in this run.', '')
  }

  if (summary.warnings.length > 0) {
    lines.push('<details>', `<summary>Warnings (${summary.warnings.length} — review manually if persistent)</summary>`, '')
    lines.push('| Track | Phase | Label | URL | Reason |')
    lines.push('| :--- | :--- | :--- | :--- | :--- |')
    for (const item of summary.warnings) {
      lines.push(
        `| \`${escapeCell(item.fieldId)}\` | ${escapeCell(item.phaseLabel)} | ${escapeCell(item.label)} | ${item.url} | ${escapeCell(item.reason)} |`
      )
    }
    lines.push('', '</details>', '')
  }

  return lines.join('\n')
}

async function main() {
  const args = parseArgs(process.argv.slice(2))
  const allEntries = collectEntries(FIELDS, args.track)

  if (allEntries.length === 0) {
    console.error(args.track ? `No resources found for track "${args.track}".` : 'No resources found.')
    process.exit(1)
  }

  const byUrl = new Map()
  for (const entry of allEntries) {
    if (!byUrl.has(entry.url)) byUrl.set(entry.url, [])
    byUrl.get(entry.url).push(entry)
  }

  let uniqueUrls = Array.from(byUrl.keys())
  if (args.limit) {
    uniqueUrls = uniqueUrls.slice(0, args.limit)
  }

  console.log(
    `[check-links] Checking ${uniqueUrls.length} unique URL(s)` +
      `${args.track ? ` in track "${args.track}"` : ''}` +
      ` (concurrency=${CONCURRENCY})...`
  )

  const checks = await runPool(uniqueUrls, CONCURRENCY, async (url) => {
    const result = await checkSingleUrl(url)
    return { url, ...result }
  })

  const broken = []
  const warnings = []
  let okCount = 0

  for (const check of checks) {
    const refs = byUrl.get(check.url) || []
    if (check.status === 'ok') {
      okCount += 1
    } else if (check.status === 'broken') {
      for (const ref of refs) {
        broken.push({ ...ref, httpStatus: check.httpStatus, reason: check.reason })
      }
    } else {
      for (const ref of refs) {
        warnings.push({ ...ref, httpStatus: check.httpStatus, reason: check.reason })
      }
    }
  }

  const summary = {
    checkedAt: new Date().toISOString(),
    uniqueUrls: checks.length,
    totalReferences: checks.reduce((sum, c) => sum + (byUrl.get(c.url)?.length || 0), 0),
    okCount,
    warnCount: checks.filter((c) => c.status === 'warn').length,
    brokenCount: checks.filter((c) => c.status === 'broken').length,
    broken,
    warnings,
  }

  const markdown = buildMarkdownReport(summary)

  if (args.out) {
    await fs.mkdir(path.dirname(path.resolve(args.out)), { recursive: true })
    await fs.writeFile(args.out, markdown, 'utf8')
    console.log(`[check-links] Wrote Markdown report to ${args.out}`)
  }

  if (args.json) {
    await fs.mkdir(path.dirname(path.resolve(args.json)), { recursive: true })
    await fs.writeFile(args.json, JSON.stringify(summary, null, 2), 'utf8')
    console.log(`[check-links] Wrote JSON report to ${args.json}`)
  }

  console.log(
    `[check-links] Done: ${summary.okCount} ok, ${summary.warnCount} warn, ${summary.brokenCount} broken.`
  )

  if (broken.length > 0) {
    console.log('\nBroken links:')
    for (const item of broken) {
      console.log(`  - [${item.fieldId}] ${item.label}: ${item.url} -> ${item.reason}`)
    }
  }

  if (args.failOnBroken && summary.brokenCount > 0) {
    process.exit(1)
  }
}

main().catch((err) => {
  console.error('[check-links] Fatal error:', err)
  process.exit(1)
})
