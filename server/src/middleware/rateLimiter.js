/**
 * Lightweight In-Memory Rate Limiting Middleware
 * Zero external dependencies. Enforces request limits per IP over a sliding window.
 * Automatically bypassed during automated test runs (NODE_ENV === 'test').
 */

/**
 * Creates an in-memory rate limiting middleware
 * @param {Object} options
 * @param {number} [options.windowMs=900000] - Window duration in milliseconds (default: 15 minutes)
 * @param {number} [options.max=30] - Max requests allowed per window per IP
 * @param {string} [options.message='Too many requests. Please try again later.'] - Error message on 429
 * @returns {Function} Express middleware
 */
const DEFAULT_MAX_ENTRIES = 10000;

const createRateLimiter = (options = {}) => {
  const windowMs = options.windowMs || 15 * 60 * 1000; // 15 mins default
  const max = options.max || 30;
  const maxEntries = options.maxEntries || DEFAULT_MAX_ENTRIES;
  const message = options.message || 'Too many authentication attempts. Please try again later.';

  // Map of ip -> Array<timestamp>
  const hits = new Map();

  const pruneExpired = (now) => {
    for (const [ip, timestamps] of hits.entries()) {
      const valid = timestamps.filter((t) => now - t < windowMs);
      if (valid.length === 0) {
        hits.delete(ip);
      } else {
        hits.set(ip, valid);
      }
    }
  };

  // Periodic cleanup every 5 minutes to prevent memory leaks
  const interval = setInterval(() => {
    pruneExpired(Date.now());
  }, 5 * 60 * 1000);

  // Allow Node process to exit even if timer is active
  if (interval.unref) {
    interval.unref();
  }

  return (req, res, next) => {
    // 1. Bypass during test execution unless explicitly overridden
    if (process.env.NODE_ENV === 'test' && !options.enableInTest) {
      return next();
    }

    const ip = req.ip || req.socket?.remoteAddress || req.connection?.remoteAddress || 'unknown-ip';
    const now = Date.now();

    const timestamps = hits.get(ip) || [];
    const validTimestamps = timestamps.filter((t) => now - t < windowMs);

    if (validTimestamps.length >= max) {
      const retryAfterSec = Math.ceil((validTimestamps[0] + windowMs - now) / 1000);
      res.setHeader('Retry-After', retryAfterSec > 0 ? retryAfterSec : 1);
      return res.status(429).json({
        success: false,
        message,
      });
    }

    // Bound tracked IP entries to protect against memory-exhaustion DoS
    if (!hits.has(ip) && hits.size >= maxEntries) {
      pruneExpired(now);
      while (hits.size >= maxEntries) {
        const oldestKey = hits.keys().next().value;
        if (oldestKey === undefined) break;
        hits.delete(oldestKey);
      }
    }

    validTimestamps.push(now);
    // Refresh insertion order for FIFO/LRU-style eviction
    hits.delete(ip);
    hits.set(ip, validTimestamps);
    next();
  };
};

// General API rate limiter across all /api routes (240 requests / 15 mins per IP)
const apiLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 240,
  message: 'Too many API requests from this IP. Please slow down and try again shortly.',
});

// Default rate limiter for sensitive authentication endpoints (30 attempts / 15 mins)
const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: 'Too many authentication attempts. Please try again in 15 minutes.',
});

// Rate limiter for external problem URL metadata fetching (20 requests / 5 mins)
const metadataLimiter = createRateLimiter({
  windowMs: 5 * 60 * 1000,
  max: 20,
  message: 'Too many metadata fetch attempts. Please wait a few minutes before trying again.',
});

// Rate limiter for AI coaching generation (15 requests / 10 mins)
const aiLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 15,
  message: 'Too many AI insight requests. Please wait a few minutes before refreshing again.',
});

// Rate limiter for bulk starter sheet imports (10 requests / 15 mins)
const importLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many starter sheet import requests. Please wait a few minutes before trying again.',
});

// Rate limiter for problem & attempt mutations (120 writes / 15 mins)
const writeLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 120,
  message: 'Too many write operations. Please wait a few minutes before trying again.',
});

// Rate limiter for external profile submission sync (20 requests / 10 mins)
const syncLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 20,
  message: 'Too many profile sync requests. Please wait a few minutes before syncing again.',
});

module.exports = {
  createRateLimiter,
  apiLimiter,
  authLimiter,
  metadataLimiter,
  aiLimiter,
  importLimiter,
  writeLimiter,
  syncLimiter,
};
