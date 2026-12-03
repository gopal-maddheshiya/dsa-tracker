/**
 * Revision Intervals and Struggle Weights for Leitner-inspired spaced repetition.
 */
const PRESET_CONFIGS = {
  balanced: {
    solved: {
      intervalDays: 14,
      struggleWeight: 0,
    },
    revisit_needed: {
      intervalDays: 5,
      struggleWeight: 1,
    },
    struggled: {
      intervalDays: 2,
      struggleWeight: 2,
    },
  },
  aggressive: {
    solved: {
      intervalDays: 7,
      struggleWeight: 0,
    },
    revisit_needed: {
      intervalDays: 2,
      struggleWeight: 1.5,
    },
    struggled: {
      intervalDays: 1,
      struggleWeight: 2.5,
    },
  },
  relaxed: {
    solved: {
      intervalDays: 30,
      struggleWeight: 0,
    },
    revisit_needed: {
      intervalDays: 10,
      struggleWeight: 0.75,
    },
    struggled: {
      intervalDays: 5,
      struggleWeight: 1.5,
    },
  },
};

const REVISION_CONFIG = PRESET_CONFIGS.balanced;

function getRevisionConfig(reviewPreset = 'balanced') {
  return PRESET_CONFIGS[reviewPreset] || PRESET_CONFIGS.balanced;
}

/**
 * Calculates priority score for spaced-repetition revision.
 * Formula: priorityScore = (daysSinceLastAttempt / intervalForStatus) + struggleWeight
 *
 * @param {string} latestStatus - 'solved' | 'revisit_needed' | 'struggled'
 * @param {Date | string} lastAttemptedAt - Timestamp of the most recent practice attempt
 * @param {Date | string} [referenceTime=new Date()] - Reference timestamp for elapsed calculation
 * @param {'balanced'|'aggressive'|'relaxed'} [reviewPreset='balanced'] - User's spaced repetition preset
 * @returns {{
 *   daysSinceLastAttempt: number,
 *   intervalDays: number,
 *   struggleWeight: number,
 *   priorityScore: number,
 *   isCoolingDown: boolean,
 *   cooldownHoursRemaining: number
 * }}
 */
function calculatePriorityScore(
  latestStatus,
  lastAttemptedAt,
  referenceTime = new Date(),
  reviewPreset = 'balanced'
) {
  const normStatus = (latestStatus || 'revisit_needed').toLowerCase();
  const presetTable = getRevisionConfig(reviewPreset);
  const config = presetTable[normStatus] || presetTable.revisit_needed;

  const parsedNow = new Date(referenceTime);
  const now = Number.isNaN(parsedNow.getTime()) ? new Date() : parsedNow;
  const parsedAttemptedAt = new Date(lastAttemptedAt);
  const attemptedAt = Number.isNaN(parsedAttemptedAt.getTime()) ? now : parsedAttemptedAt;

  // Elapsed milliseconds between reference time and attempt timestamp
  const diffMs = now.getTime() - attemptedAt.getTime();

  // Safely clamp to 0 if future historical date was supplied
  const rawDays = Math.max(0, diffMs / (1000 * 60 * 60 * 24));
  const daysSinceLastAttempt = Math.round(rawDays * 100) / 100;

  // Compute exact priority score
  const rawScore = rawDays / config.intervalDays + config.struggleWeight;
  const priorityScore = Math.round(rawScore * 10000) / 10000;

  // 12-hour resting window cooldown check
  const COOLDOWN_HOURS = 12;
  const elapsedHours = diffMs / (1000 * 60 * 60);
  const isCoolingDown = elapsedHours < COOLDOWN_HOURS;
  const cooldownHoursRemaining = isCoolingDown
    ? Math.max(0, Math.round((COOLDOWN_HOURS - elapsedHours) * 10) / 10)
    : 0;

  return {
    daysSinceLastAttempt,
    intervalDays: config.intervalDays,
    struggleWeight: config.struggleWeight,
    priorityScore,
    isCoolingDown,
    cooldownHoursRemaining,
  };
}

module.exports = {
  PRESET_CONFIGS,
  REVISION_CONFIG,
  getRevisionConfig,
  calculatePriorityScore,
};
