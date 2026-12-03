export const PLATFORM_NAMES = {
  leetcode: 'LeetCode',
  gfg: 'GeeksforGeeks',
  codechef: 'CodeChef',
  hackerrank: 'HackerRank',
  other: 'Other',
};

export const SUPPORTED_PLATFORMS = [
  'leetcode',
  'gfg',
  'codechef',
  'hackerrank',
  'other',
];

export const SUPPORTED_DIFFICULTIES = ['easy', 'medium', 'hard'];

export const ATTEMPT_STATUSES = ['solved', 'revisit_needed', 'struggled'];

/**
 * Format timestamp to relative or short date string
 * @param {string | Date} dateStr
 */
export function formatRelativeDate(dateStr) {
  if (!dateStr) return '—';
  try {
    const date = new Date(dateStr);
    if (Number.isNaN(date.getTime())) return '—';

    const now = new Date();
    const diffMs = now - date;
    if (diffMs < 0) {
      if (Math.abs(diffMs) <= 60 * 1000) return 'Just now';
      return date.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
      });
    }

    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
      if (diffHours === 0) {
        const diffMinutes = Math.floor(diffMs / (1000 * 60));
        return diffMinutes <= 1 ? 'Just now' : `${diffMinutes}m ago`;
      }
      return `${diffHours}h ago`;
    }
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays}d ago`;

    return date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
    });
  } catch {
    return '—';
  }
}
