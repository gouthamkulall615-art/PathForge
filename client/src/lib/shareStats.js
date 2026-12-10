/**
 * shareStats.js
 *
 * Pure helper to compute track progress and per-phase Forge heat states
 * for the Share Progress card. Reuses getPhaseState from nodeState.js so
 * Cold / Heating / Forged rules live in one place.
 */

import { getPhaseState } from './nodeState'

export const SHARE_FORMATS = {
  landscape: {
    id: 'landscape',
    label: 'LinkedIn',
    dimensionsLabel: '1200×630',
    width: 1200,
    height: 630,
  },
  square: {
    id: 'square',
    label: 'Square',
    dimensionsLabel: '1080×1080',
    width: 1080,
    height: 1080,
  },
}

/**
 * Computes shareable progress metrics for a track.
 *
 * @param {Object} field - Track object from fields.js
 * @param {Set<string>|Array<string>} completedTopicIds - Completed topic IDs
 * @returns {{
 *   percent: number,
 *   topicsDone: number,
 *   topicsTotal: number,
 *   phasesForged: number,
 *   phasesTotal: number,
 *   phaseStates: Array<{
 *     phaseId: string,
 *     label: string,
 *     name: string,
 *     level: string,
 *     done: number,
 *     total: number,
 *     percent: number,
 *     heatState: 'cold'|'heating'|'forged',
 *     isComplete: boolean,
 *     hasProgress: boolean,
 *   }>
 * }}
 */
export function getShareStats(field, completedTopicIds) {
  if (!field || !Array.isArray(field.phases)) {
    return {
      percent: 0,
      topicsDone: 0,
      topicsTotal: 0,
      phasesForged: 0,
      phasesTotal: 0,
      phaseStates: [],
    }
  }

  const completedSet =
    completedTopicIds instanceof Set
      ? completedTopicIds
      : new Set(Array.isArray(completedTopicIds) ? completedTopicIds : [])

  let topicsDone = 0
  let topicsTotal = 0
  let phasesForged = 0

  const phaseStates = field.phases.map((phase) => {
    const state = getPhaseState(phase, completedSet)
    topicsDone += state.done
    topicsTotal += state.total
    if (state.heatState === 'forged') {
      phasesForged += 1
    }

    return {
      phaseId: phase.id,
      label: phase.label,
      name: phase.name,
      level: phase.level,
      done: state.done,
      total: state.total,
      percent: state.percent,
      heatState: state.heatState,
      isComplete: state.isComplete,
      hasProgress: state.hasProgress,
    }
  })

  const percent = topicsTotal > 0 ? Math.round((topicsDone / topicsTotal) * 100) : 0

  return {
    percent,
    topicsDone,
    topicsTotal,
    phasesForged,
    phasesTotal: field.phases.length,
    phaseStates,
  }
}
