import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('--- Running Option B Auth, OAuth & Recovery UI Tests ---');

const forgotSrc = fs.readFileSync(
  path.resolve(__dirname, '../src/components/auth/ForgotPasswordModal.jsx'),
  'utf8'
);
const loginSrc = fs.readFileSync(path.resolve(__dirname, '../src/pages/LoginPage.jsx'), 'utf8');
const signupSrc = fs.readFileSync(path.resolve(__dirname, '../src/pages/SignupPage.jsx'), 'utf8');
const shellSrc = fs.readFileSync(path.resolve(__dirname, '../src/components/auth/AuthShell.jsx'), 'utf8');
const gsiSrc = fs.readFileSync(
  path.resolve(__dirname, '../src/components/auth/GoogleSignInButton.jsx'),
  'utf8'
);
const protectedSrc = fs.readFileSync(path.resolve(__dirname, '../src/routes/ProtectedRoute.jsx'), 'utf8');
const vercelSrc = fs.readFileSync(path.resolve(__dirname, '../vercel.json'), 'utf8');

// 1. Non-enumerating copy + dark AuthShell containment
assert.ok(!forgotSrc.includes('token has been initialized'), 'ForgotPasswordModal must not leak enumeration copy');
assert.ok(!forgotSrc.includes('err?.response'), 'ForgotPasswordModal must read normalized err.data/err.message');
assert.ok(loginSrc.includes('<ForgotPasswordModal') && loginSrc.indexOf('<ForgotPasswordModal') < loginSrc.indexOf('</AuthShell>'), 'ForgotPasswordModal should inherit dark AuthShell tokens');

// 2. Error normalization in SignupPage
assert.ok(signupSrc.includes('err?.data?.message || err?.message'), 'SignupPage must display normalized server errors');

// 3. AuthShell RGB tokens + React fetchPriority
assert.ok(shellSrc.includes('--accent-rgb') && shellSrc.includes('--danger-rgb'), 'AuthShell defines RGB CSS vars');
assert.ok(shellSrc.includes('fetchPriority="high"'), 'AuthShell uses valid React fetchPriority prop');

// 4. GoogleSignInButton disabled state, timeout reset, and retry UI
assert.ok(gsiSrc.includes('disabled={disabled || isConnecting || isInitializing}'), 'Google button stays disabled while initializing');
assert.ok(gsiSrc.includes('Retry Google Sign-In'), 'GoogleSignInButton provides retry button on SDK load timeout');
assert.ok(!gsiSrc.includes('accounts.id.prompt'), 'Dead accounts.id.prompt fallback removed');

// 5. ProtectedRoute reconnect screen & vercel DNS prefetch
assert.ok(protectedSrc.includes('Retry Connection') && protectedSrc.includes('sessionError'), 'ProtectedRoute handles transient server wakeup gracefully');
assert.ok(!vercelSrc.includes('"value": "off"'), 'vercel.json X-DNS-Prefetch-Control aligns with index.html dns-prefetch');

console.log('--- All Option B Client Auth Tests Passed ---');
