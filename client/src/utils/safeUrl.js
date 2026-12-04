/**
 * Validates that an external link uses a safe HTTP or HTTPS protocol.
 * Blocks dangerous schemes like `javascript:`, `data:`, or `vbscript:`.
 *
 * @param {string} rawUrl
 * @returns {string | null} Normalized HTTP(S) URL or null if invalid/unsafe
 */
export function toSafeExternalUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
