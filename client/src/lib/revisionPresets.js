/**
 * Canonical Leitner-inspired Spaced Repetition Preset Schedule & Struggle Weights.
 * Matches backend server/src/utils/priorityScore.js strictly.
 */
export const REVISION_PRESETS = {
  balanced: {
    id: 'balanced',
    title: 'Balanced Cadence',
    description: 'Standard intervals: Struggled 2d · Revisit 5d · Solved 14d. Ideal for steady long-term recall.',
    struggled: { intervalDays: 2, struggleWeight: 2.0 },
    revisit_needed: { intervalDays: 5, struggleWeight: 1.0 },
    solved: { intervalDays: 14, struggleWeight: 0.0 },
  },
  aggressive: {
    id: 'aggressive',
    title: 'Interview Sprint',
    description: 'Accelerated intervals: Struggled 1d · Revisit 2d · Solved 7d. High intensity for upcoming rounds.',
    struggled: { intervalDays: 1, struggleWeight: 2.5 },
    revisit_needed: { intervalDays: 2, struggleWeight: 1.5 },
    solved: { intervalDays: 7, struggleWeight: 0.0 },
  },
  relaxed: {
    id: 'relaxed',
    title: 'Relaxed Recall',
    description: 'Gentle intervals: Struggled 5d · Revisit 10d · Solved 30d. Low pressure for casual practice.',
    struggled: { intervalDays: 5, struggleWeight: 1.5 },
    revisit_needed: { intervalDays: 10, struggleWeight: 0.75 },
    solved: { intervalDays: 30, struggleWeight: 0.0 },
  },
};

export function getPresetConfig(presetId) {
  return REVISION_PRESETS[presetId] || REVISION_PRESETS.balanced;
}
