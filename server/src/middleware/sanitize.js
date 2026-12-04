/**
 * Input Sanitization Middleware
 * Strips MongoDB query operator keys (e.g. "$gt", "$ne", "$regex", "$where")
 * and JavaScript prototype-pollution keys ("__proto__", "constructor", "prototype")
 * recursively across req.body, req.query, and req.params.
 */

const BLOCKED_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function isUnsafeKey(key) {
  return (
    typeof key === 'string' &&
    (key.startsWith('$') || key.includes('.') || BLOCKED_KEYS.has(key))
  );
}

function sanitizeValue(value, depth = 0) {
  if (depth > 20 || value === null || value === undefined) {
    return value;
  }

  if (typeof value === 'string') {
    // Strip null bytes from string values
    return value.includes('\0') ? value.replace(/\0/g, '') : value;
  }

  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      value[i] = sanitizeValue(value[i], depth + 1);
    }
    return value;
  }

  if (typeof value === 'object' && !(value instanceof Date) && !Buffer.isBuffer(value)) {
    for (const key of Object.keys(value)) {
      if (isUnsafeKey(key)) {
        delete value[key];
      } else {
        value[key] = sanitizeValue(value[key], depth + 1);
      }
    }
    return value;
  }

  return value;
}

const sanitizeInput = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    sanitizeValue(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    sanitizeValue(req.query);
  }
  if (req.params && typeof req.params === 'object') {
    sanitizeValue(req.params);
  }
  next();
};

module.exports = {
  sanitizeInput,
  sanitizeValue,
  isUnsafeKey,
};
