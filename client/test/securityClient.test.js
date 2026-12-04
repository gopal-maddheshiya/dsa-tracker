import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { toSafeExternalUrl } from '../src/utils/safeUrl.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('--- Running Client Security Hardening Tests ---');

// 1. Safe external URL filtering
assert.strictEqual(
  toSafeExternalUrl('https://leetcode.com/problems/two-sum/'),
  'https://leetcode.com/problems/two-sum/'
);
assert.strictEqual(toSafeExternalUrl('http://example.com/path'), 'http://example.com/path');
assert.strictEqual(toSafeExternalUrl('javascript:alert(document.cookie)'), null);
assert.strictEqual(toSafeExternalUrl('  JAVASCRIPT:alert(1)'), null);
assert.strictEqual(toSafeExternalUrl('data:text/html,<script>alert(1)</script>'), null);
assert.strictEqual(toSafeExternalUrl('vbscript:msgbox(1)'), null);
assert.strictEqual(toSafeExternalUrl('/relative/path'), null);
assert.strictEqual(toSafeExternalUrl(''), null);
assert.strictEqual(toSafeExternalUrl(null), null);
console.log('✓ 1. toSafeExternalUrl blocks dangerous protocols and accepts HTTP/HTTPS');

// 2. Verify vercel.json enforces critical security headers
const vercelPath = path.resolve(__dirname, '../vercel.json');
const vercelConfig = JSON.parse(fs.readFileSync(vercelPath, 'utf8'));
const catchAllRule = vercelConfig.headers.find((h) => h.source === '/(.*)');
assert.ok(catchAllRule, 'Catch-all header rule must exist in vercel.json');

const headerMap = Object.fromEntries(catchAllRule.headers.map((h) => [h.key, h.value]));
assert.strictEqual(headerMap['X-Content-Type-Options'], 'nosniff');
assert.strictEqual(headerMap['X-Frame-Options'], 'DENY');
assert.ok(headerMap['Strict-Transport-Security']?.includes('max-age=31536000'));
assert.ok(headerMap['Content-Security-Policy']?.includes("frame-ancestors 'none'"));
assert.ok(headerMap['Content-Security-Policy']?.includes("object-src 'none'"));
assert.ok(headerMap['Content-Security-Policy']?.includes('https://accounts.google.com'));
console.log('✓ 2. client/vercel.json CSP & security headers verified');

console.log('--- All Client Security Hardening Tests Passed ---');
