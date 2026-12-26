import { getTopicId } from './topicId.js'

/**
 * Builds a flat, pre-normalized search index across all tracks, phases, topics, and resources.
 * @param {Array} fields
 * @returns {Array<Object>}
 */
export function buildSearchIndex(fields = []) {
  const items = []

  for (const field of fields) {
    items.push({
      id: `track:${field.id}`,
      kind: 'track',
      title: field.name,
      subtitle: field.desc,
      fieldId: field.id,
      fieldName: field.name,
      href: `/tracks/${field.id}`,
      searchText: `${field.name} ${field.desc || ''} ${field.id}`.toLowerCase(),
    })

    for (const phase of field.phases || []) {
      items.push({
        id: `phase:${phase.id}`,
        kind: 'phase',
        title: `${phase.label}: ${phase.name}`,
        subtitle: `${field.name} · ${phase.duration || phase.level || ''}`.trim(),
        fieldId: field.id,
        fieldName: field.name,
        phaseId: phase.id,
        href: `/tracks/${field.id}?q=${encodeURIComponent(phase.name)}`,
        searchText: `${phase.label} ${phase.name} ${phase.desc || ''} ${field.name}`.toLowerCase(),
      })

      for (const topic of phase.topics || []) {
        const topicId = getTopicId(phase.id, topic.name)
        items.push({
          id: `topic:${topicId}`,
          kind: 'topic',
          title: topic.name,
          subtitle: `${field.name} · ${phase.label}`,
          detail: topic.detail || '',
          fieldId: field.id,
          fieldName: field.name,
          phaseId: phase.id,
          topicId,
          href: `/tracks/${field.id}?q=${encodeURIComponent(topic.name)}`,
          searchText: `${topic.name} ${topic.detail || ''} ${phase.name} ${field.name}`.toLowerCase(),
        })
      }

      for (let i = 0; i < (phase.resources || []).length; i += 1) {
        const r = phase.resources[i]
        items.push({
          id: `res:${phase.id}:${i}`,
          kind: 'resource',
          title: r.label,
          subtitle: `${field.name} · ${phase.label}`,
          fieldId: field.id,
          fieldName: field.name,
          phaseId: phase.id,
          url: r.url,
          resourceType: r.type || 'docs',
          lang: r.lang || null,
          recommended: r.recommended === true,
          searchText: `${r.label} ${r.note || ''} ${phase.name} ${field.name} ${r.lang || ''} ${r.type || ''}`.toLowerCase(),
        })
      }
    }
  }

  return items
}

/**
 * Queries the search index with prefix/title weighting and category filtering.
 */
export function querySearchIndex(index, query, { category = 'all', preferredLang = 'all', limit = 24 } = {}) {
  const q = String(query || '').toLowerCase().trim()
  const filtered = category === 'all' ? index : index.filter((item) => item.kind === category)

  if (!q) {
    // Empty query: show all 10 tracks first, then a handful of popular starting items
    const tracks = filtered.filter((item) => item.kind === 'track')
    const rest = category === 'all' ? filtered.filter((item) => item.kind === 'topic').slice(0, 6) : filtered.slice(0, limit)
    return (tracks.length > 0 ? [...tracks, ...rest] : rest).slice(0, limit)
  }

  const terms = q.split(/\s+/).filter(Boolean)
  const scored = []

  for (const item of filtered) {
    if (!terms.every((t) => item.searchText.includes(t))) continue

    const lowerTitle = item.title.toLowerCase()
    let score = 0
    if (lowerTitle === q) score += 100
    else if (lowerTitle.startsWith(q)) score += 60
    else if (lowerTitle.includes(q)) score += 40
    else score += 15

    if (item.kind === 'track') score += 18
    else if (item.kind === 'topic') score += 10
    else if (item.kind === 'phase') score += 8
    if (item.recommended) score += 6
    if (preferredLang !== 'all' && item.kind === 'resource' && item.lang === preferredLang) {
      score += 14
    }

    scored.push({ item, score })
  }

  scored.sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title))
  return scored.slice(0, limit).map((s) => s.item)
}
