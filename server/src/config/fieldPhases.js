/**
 * Canonical mapping from track `fieldId` to its `phase.id` values.
 * Kept in sync with `client/src/data/fields.js` so `server/` can run standalone
 * without importing frontend source files.
 *
 * Note: `uxdesign` uses `ux_p*` and `datascience` uses `ds_p*` — never assume
 * topic IDs share the `${fieldId}_` prefix.
 */
export const FIELD_PHASE_IDS = {
  frontend: ['frontend_p1', 'frontend_p2', 'frontend_p3', 'frontend_p4', 'frontend_p5'],
  backend: ['backend_p1', 'backend_p2', 'backend_p3', 'backend_p4'],
  ml: ['ml_p1', 'ml_p2', 'ml_p3', 'ml_p4'],
  devops: ['devops_p1', 'devops_p2', 'devops_p3', 'devops_p4'],
  cyber: ['cyber_p1', 'cyber_p2', 'cyber_p3', 'cyber_p4'],
  uxdesign: ['ux_p1', 'ux_p2', 'ux_p3', 'ux_p4'],
  datascience: ['ds_p1', 'ds_p2', 'ds_p3', 'ds_p4'],
  mobile: ['mobile_p1', 'mobile_p2', 'mobile_p3', 'mobile_p4'],
  cloud: ['cloud_p1', 'cloud_p2', 'cloud_p3', 'cloud_p4'],
  blockchain: ['blockchain_p1', 'blockchain_p2', 'blockchain_p3', 'blockchain_p4'],
}

/**
 * Returns the list of valid phase IDs for a given field ID, or null if unknown.
 * @param {string} fieldId
 * @returns {string[]|null}
 */
export function getPhaseIdsForField(fieldId) {
  if (typeof fieldId !== 'string') return null
  const key = fieldId.trim()
  return Object.prototype.hasOwnProperty.call(FIELD_PHASE_IDS, key)
    ? FIELD_PHASE_IDS[key]
    : null
}
