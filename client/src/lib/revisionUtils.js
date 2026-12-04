/**
 * Revision Utility Helpers
 * Deterministic explanation templates, timing categorizations, and score formatting.
 */

/**
 * Format elapsed days into human-readable label
 * @param {number} days
 * @returns {string}
 */
export function formatDaysElapsed(days) {
  if (days === null || days === undefined || isNaN(days)) {
    return '—';
  }
  const rounded = Math.round(days);
  if (rounded <= 0) {
    return '< 1 day ago';
  }
  if (rounded === 1) {
    return '1 day ago';
  }
  return `${rounded} days ago`;
}

/**
 * Format target revision interval
 * @param {number} intervalDays
 * @returns {string}
 */
export function formatInterval(intervalDays) {
  if (!intervalDays && intervalDays !== 0) return '—';
  return `${intervalDays}-day interval`;
}

/**
 * Categorize timing state into mutually exclusive states: Overdue vs Due vs Upcoming
 * Precedence hierarchy:
 * 1. daysSinceLastAttempt > intervalDays  -> 'overdue'
 * 2. daysSinceLastAttempt >= intervalDays -> 'due'
 * 3. else                                -> 'upcoming'
 * @param {number} daysSinceLastAttempt
 * @param {number} intervalDays
 * @returns {{ state: 'overdue' | 'due' | 'upcoming', label: string, badgeClass: string }}
 */
export function getRevisionTimingState(daysSinceLastAttempt = 0, intervalDays = 14) {
  if (daysSinceLastAttempt > intervalDays) {
    return {
      state: 'overdue',
      label: 'Overdue for revision',
      badgeClass: 'text-rose-700 dark:text-rose-400 bg-rose-500/10 border-rose-500/25',
    };
  }

  if (daysSinceLastAttempt >= intervalDays) {
    return {
      state: 'due',
      label: 'Due for revision',
      badgeClass: 'text-amber-700 dark:text-amber-400 bg-amber-500/10 border-amber-500/25',
    };
  }

  return {
    state: 'upcoming',
    label: 'Upcoming review',
    badgeClass: 'text-text-secondary bg-surface-2 border-line',
  };
}

/**
 * Deterministic human-readable explanation template for why a problem is surfaced
 * @param {string} latestStatus - 'struggled' | 'revisit_needed' | 'solved'
 * @param {number} daysSinceLastAttempt
 * @param {number} intervalDays
 * @returns {string}
 */
export function formatRevisionReason(latestStatus, daysSinceLastAttempt, intervalDays) {
  const norm = (latestStatus || '').toLowerCase();
  const daysStr = Math.round(daysSinceLastAttempt || 0);

  if (norm === 'struggled') {
    return `You struggled with this problem previously, so its revision interval is short (${intervalDays} days) to reinforce retention.`;
  }

  if (norm === 'revisit_needed') {
    return `Marked for another pass and has reached its ${intervalDays}-day revision threshold (${daysStr} days elapsed).`;
  }

  if (norm === 'solved') {
    return `Solved previously and resurfaced after its ${intervalDays}-day interval to prevent forgetting curve decay.`;
  }

  return `Surfaced for practice based on your attempt history and ${intervalDays}-day revision interval.`;
}

/**
 * Format numerical priority score to 2 decimal places safely
 * @param {number} score
 * @returns {string}
 */
export function formatPriorityScore(score) {
  if (typeof score !== 'number' || isNaN(score)) {
    return '—';
  }
  return score.toFixed(2);
}

/**
 * Format 1-based index into padded rank (e.g. 01, 02)
 * @param {number} index
 * @returns {string}
 */
export function formatRank(index) {
  return String(index + 1).padStart(2, '0');
}

/**
 * Categorize numeric priority score into subtle priority tiers
 * @param {number} score
 * @returns {{ label: string, badgeClass: string }}
 */
export function getPriorityTier(score) {
  if (typeof score !== 'number' || isNaN(score)) {
    return { label: 'Standard', badgeClass: 'text-muted bg-surface-2 border-line' };
  }
  if (score >= 4.0) {
    return { label: 'High priority', badgeClass: 'text-rose-700 dark:text-rose-400 bg-rose-500/10 border-rose-500/25' };
  }
  if (score >= 2.0) {
    return { label: 'Moderate', badgeClass: 'text-amber-700 dark:text-amber-400 bg-amber-500/10 border-amber-500/25' };
  }
  return { label: 'Standard', badgeClass: 'text-text-secondary bg-surface-2 border-line' };
}

/**
 * Target time-box budgets by problem difficulty (in minutes).
 * @param {string} difficulty
 * @returns {number}
 */
export function getTargetMinutesForDifficulty(difficulty) {
  const key = String(difficulty || '').toLowerCase();
  if (key === 'easy') return 15;
  if (key === 'hard') return 50;
  return 30;
}

/**
 * Format elapsed seconds into clean zero-padded MM:SS tabular clock readout.
 * @param {number} totalSeconds
 * @returns {string}
 */
export function formatElapsedClock(totalSeconds) {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

