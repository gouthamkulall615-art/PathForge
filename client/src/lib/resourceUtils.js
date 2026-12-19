/**
 * Pure helpers for filtering and sorting phase resources.
 */

export function hasLangResources(resources) {
  return Array.isArray(resources) && resources.some((r) => r.lang === 'en' || r.lang === 'hi')
}

export function filterAndSortResources(resources, langFilter = 'all') {
  if (!Array.isArray(resources)) return []

  const hasLang = hasLangResources(resources)
  const filtered =
    !hasLang || langFilter === 'all'
      ? resources
      : resources.filter((r) => !r.lang || r.lang === langFilter)

  return [...filtered].sort((a, b) => Number(!!b.recommended) - Number(!!a.recommended))
}
