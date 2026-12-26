import { getTopicId } from './topicId.js'

const DAY_MS = 24 * 60 * 60 * 1000

/**
 * Formats a Date as a local calendar day key: `YYYY-MM-DD`.
 * @param {Date} date
 * @returns {string}
 */
export function toLocalDayKey(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function parseDayKey(key) {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

function addDays(date, days) {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
  return next
}

function buildTopicLookup(fields) {
  const lookup = new Map()
  if (!Array.isArray(fields)) return lookup
  for (const field of fields) {
    for (const phase of field.phases || []) {
      for (const topic of phase.topics || []) {
        const id = getTopicId(phase.id, topic.name)
        lookup.set(id, {
          topicId: id,
          topicName: topic.name,
          phaseId: phase.id,
          phaseLabel: phase.label,
          phaseName: phase.name,
          fieldId: field.id,
          fieldName: field.name,
        })
      }
    }
  }
  return lookup
}

/**
 * Pure helper computing streaks, heatmap matrix, and recent activity from `topicCompletedAt`.
 * Only counts topics that are currently in `completedSet` and have valid ISO timestamps.
 */
export function getStreakStats(topicCompletedAt = {}, completedSet = new Set(), fields = [], options = {}) {
  const weeks = options.weeks || 20
  const now = options.now instanceof Date ? options.now : new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const todayKey = toLocalDayKey(today)
  const yesterdayKey = toLocalDayKey(addDays(today, -1))

  const dayCounts = new Map()
  const validEvents = []
  let trackedCount = 0

  for (const topicId of completedSet) {
    const iso = topicCompletedAt?.[topicId]
    if (typeof iso !== 'string') continue
    const ms = Date.parse(iso)
    if (!Number.isFinite(ms)) continue

    trackedCount += 1
    const dt = new Date(ms)
    const dayKey = toLocalDayKey(dt)
    dayCounts.set(dayKey, (dayCounts.get(dayKey) || 0) + 1)
    validEvents.push({ topicId, completedAt: iso, ms })
  }

  const totalCompleted = completedSet.size
  const untrackedLegacyCount = Math.max(0, totalCompleted - trackedCount)
  const totalActiveDays = dayCounts.size

  // Current streak: alive if user completed at least 1 topic today or yesterday.
  let currentStreak = 0
  let cursor = dayCounts.has(todayKey)
    ? today
    : dayCounts.has(yesterdayKey)
      ? addDays(today, -1)
      : null

  while (cursor && dayCounts.has(toLocalDayKey(cursor))) {
    currentStreak += 1
    cursor = addDays(cursor, -1)
  }

  // Longest streak across all recorded active days.
  const sortedKeys = Array.from(dayCounts.keys()).sort()
  let longestStreak = 0
  let running = 0
  let prevDate = null

  for (const key of sortedKeys) {
    const dt = parseDayKey(key)
    if (prevDate) {
      const diffDays = Math.round((dt.getTime() - prevDate.getTime()) / DAY_MS)
      running = diffDays === 1 ? running + 1 : 1
    } else {
      running = 1
    }
    if (running > longestStreak) longestStreak = running
    prevDate = dt
  }

  // Heatmap aligned to Sunday–Saturday week columns ending on the current week.
  const endDow = today.getDay() // 0 = Sun .. 6 = Sat
  const endOfGrid = addDays(today, 6 - endDow)
  const totalCells = weeks * 7
  const startOfGrid = addDays(endOfGrid, -(totalCells - 1))

  const weekColumns = []
  let maxDayCount = 0
  let completedLast7Days = 0
  const sevenDaysAgoKey = toLocalDayKey(addDays(today, -6))

  for (let w = 0; w < weeks; w += 1) {
    const col = []
    for (let d = 0; d < 7; d += 1) {
      const cellDate = addDays(startOfGrid, w * 7 + d)
      const key = toLocalDayKey(cellDate)
      const isFuture = cellDate.getTime() > today.getTime()
      const count = isFuture ? 0 : (dayCounts.get(key) || 0)
      if (count > maxDayCount) maxDayCount = count
      if (!isFuture && key >= sevenDaysAgoKey && key <= todayKey) {
        completedLast7Days += count
      }
      col.push({
        dateKey: key,
        date: cellDate,
        count,
        isFuture,
        isToday: key === todayKey,
        level: isFuture ? -1 : getHeatLevel(count),
      })
    }
    weekColumns.push(col)
  }

  // Recent activity resolved against FIELDS.
  const lookup = buildTopicLookup(fields)
  validEvents.sort((a, b) => b.ms - a.ms)
  const recentActivity = validEvents.slice(0, options.recentLimit || 8).map((ev) => {
    const meta = lookup.get(ev.topicId)
    return {
      topicId: ev.topicId,
      completedAt: ev.completedAt,
      topicName: meta?.topicName || ev.topicId,
      phaseLabel: meta?.phaseLabel || '',
      fieldId: meta?.fieldId || '',
      fieldName: meta?.fieldName || '',
    }
  })

  return {
    currentStreak,
    longestStreak,
    totalActiveDays,
    completedLast7Days,
    totalCompleted,
    trackedCount,
    untrackedLegacyCount,
    maxDayCount,
    weekColumns,
    recentActivity,
  }
}

export function getHeatLevel(count) {
  if (!count || count <= 0) return 0
  if (count === 1) return 1
  if (count <= 3) return 2
  if (count <= 5) return 3
  return 4
}
