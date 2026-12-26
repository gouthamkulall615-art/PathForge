/**
 * Pure helpers for filtering and sorting phase resources.
 */

export function hasLangResources(resources) {
  return Array.isArray(resources) && resources.some((r) => r.lang === 'en' || r.lang === 'hi')
}

export function sortRecommendedFirst(resources) {
  return [...resources].sort((a, b) => Number(!!b.recommended) - Number(!!a.recommended))
}

/**
 * Filters resources by language and sorts recommended picks first.
 * When `langFilter` is `'hi'` or `'en'` and zero resources match, falls back to
 * showing all resources so learners never see an empty box.
 */
export function filterAndSortResourcesWithMeta(resources, langFilter = 'all') {
  if (!Array.isArray(resources)) {
    return { resources: [], fellBackToAll: false, requestedLang: langFilter }
  }

  const hasLang = hasLangResources(resources)
  if (!hasLang || langFilter === 'all') {
    return {
      resources: sortRecommendedFirst(resources),
      fellBackToAll: false,
      requestedLang: langFilter,
    }
  }

  const exactMatches = resources.filter((r) => r.lang === langFilter)
  if (exactMatches.length === 0) {
    return {
      resources: sortRecommendedFirst(resources),
      fellBackToAll: true,
      requestedLang: langFilter,
    }
  }

  // Include matching language resources plus any untagged resources
  const filtered = resources.filter((r) => !r.lang || r.lang === langFilter)
  return {
    resources: sortRecommendedFirst(filtered),
    fellBackToAll: false,
    requestedLang: langFilter,
  }
}

export function filterAndSortResources(resources, langFilter = 'all') {
  return filterAndSortResourcesWithMeta(resources, langFilter).resources
}
