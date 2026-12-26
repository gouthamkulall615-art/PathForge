const STOP_WORDS = new Set(['and', 'for', 'the', 'with', 'using', 'basic', 'basics', 'fundamentals'])

function normalizedTokens(value) {
  return new Set(
    (String(value || '').toLowerCase().match(/[a-z0-9]+(?:\+\+|#)?/g) || [])
      .map((token) => token.length > 4 && token.endsWith('s') ? token.slice(0, -1) : token)
  )
}

export function matchesTopicSkill(topic, skill) {
  const requested = String(skill || '').trim().toLowerCase()
  if (!requested) return false
  const topicText = `${topic?.name || ''} ${topic?.detail || ''}`.toLowerCase()
  const normalizedRequested = requested.replace(/[^a-z0-9+#]+/g, ' ').trim()
  const normalizedTopic = topicText.replace(/[^a-z0-9+#]+/g, ' ').trim()
  if (normalizedRequested && normalizedTopic.includes(normalizedRequested)) return true

  const topicTokens = normalizedTokens(topicText)
  const skillTokens = [...normalizedTokens(requested)]
    .filter((token) => (token.length >= 3 || ['ai', 'ml', 'js'].includes(token)) && !STOP_WORDS.has(token))
  return skillTokens.some((token) => topicTokens.has(token))
}
