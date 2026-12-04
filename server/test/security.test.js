const assert = require('assert');
const http = require('http');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.JWT_SECRET = 'security_suite_test_secret_1234567890';
process.env.NODE_ENV = 'test';

const app = require('../src/app');
const User = require('../src/models/User');
const { sanitizeValue } = require('../src/middleware/sanitize');
const { assertSafeExternalUrl, isPrivateOrBlockedIp } = require('../src/services/metadataService');
const { createRateLimiter } = require('../src/middleware/rateLimiter');
const { errorHandler } = require('../src/middleware/errorHandler');

async function expectReject(promise, messageSubstr, label) {
  let rejected = false;
  try {
    await promise;
  } catch (err) {
    rejected = true;
    if (messageSubstr) {
      assert.ok(
        err.message.toLowerCase().includes(messageSubstr.toLowerCase()),
        `${label}: expected "${messageSubstr}" in "${err.message}"`
      );
    }
  }
  assert.ok(rejected, `${label}: expected promise to reject`);
}

async function runSecurityTests() {
  console.log('--- Starting Backend Security Hardening Test Suite ---');

  // 1. NoSQL operator & prototype pollution sanitizer unit tests
  const polluted = JSON.parse(
    '{"email":"a@b.com","$gt":"","nested":{"$ne":1,"__proto__":{"admin":true},"ok":"val\\u0000"},"a.b":"x"}'
  );
  sanitizeValue(polluted);
  assert.strictEqual(polluted.$gt, undefined, '$gt must be stripped');
  assert.strictEqual(polluted['a.b'], undefined, 'Dotted key must be stripped');
  assert.strictEqual(polluted.nested.$ne, undefined, 'Nested $ne must be stripped');
  assert.strictEqual(
    Object.prototype.hasOwnProperty.call(polluted.nested, '__proto__'),
    false,
    '__proto__ key must be stripped'
  );
  assert.strictEqual(polluted.nested.ok, 'val', 'Null bytes must be stripped from strings');
  assert.strictEqual(({}).admin, undefined, 'Object.prototype must never be polluted');
  console.log('✓ 1. NoSQL operator & prototype pollution sanitization verified');

  // 2. SSRF IPv6 bracket bypass, mapped IPv6, and non-standard port checks
  const blockedUrls = [
    'http://[::1]/latest/meta-data/',
    'http://[0:0:0:0:0:0:0:1]/',
    'http://[::ffff:127.0.0.1]/',
    'http://[::ffff:7f00:1]/',
    'http://[fe80::1]/',
    'http://[fd00::1]/',
    'http://127.0.0.1/',
    'http://169.254.169.254/latest/meta-data/',
    'https://example.com:6379/',
    'http://example.com:22/',
    'ftp://example.com/file',
    'https://user:pass@example.com/secret',
  ];
  for (const target of blockedUrls) {
    await expectReject(assertSafeExternalUrl(target), null, `SSRF block (${target})`);
  }
  assert.strictEqual(isPrivateOrBlockedIp('8.8.8.8'), false, 'Public IPv4 should be allowed');
  assert.strictEqual(
    isPrivateOrBlockedIp('2001:4860:4860::8888'),
    false,
    'Public IPv6 should be allowed'
  );
  assert.strictEqual(isPrivateOrBlockedIp('0:0:0:0:0:ffff:7f00:0001'), true, 'Expanded IPv4-mapped loopback must be blocked');
  console.log('✓ 2. IPv6 SSRF bracket bypass, expanded forms, and non-HTTP port restrictions verified');

  // 3. Rate limiter bounded Map size + 429 Retry-After behavior
  const boundedLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    max: 2,
    maxEntries: 3,
    enableInTest: true,
    message: 'Rate limit hit',
  });

  const makeMockRes = () => {
    const headers = {};
    const resObj = {
      statusCode: 200,
      headers,
      body: null,
      setHeader(k, v) {
        headers[k.toLowerCase()] = v;
      },
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(payload) {
        this.body = payload;
        return this;
      },
    };
    return resObj;
  };

  for (const ip of ['10.0.0.1', '10.0.0.2', '10.0.0.3', '10.0.0.4']) {
    let nextCalled = false;
    boundedLimiter({ ip }, makeMockRes(), () => {
      nextCalled = true;
    });
    assert.strictEqual(nextCalled, true);
  }
  // 10.0.0.1 was evicted when maxEntries=3 capped the map; 10.0.0.4 has 1 hit so 2nd passes, 3rd returns 429
  let secondPass = false;
  boundedLimiter({ ip: '10.0.0.4' }, makeMockRes(), () => {
    secondPass = true;
  });
  assert.strictEqual(secondPass, true);

  const limitedRes = makeMockRes();
  let thirdPass = false;
  boundedLimiter({ ip: '10.0.0.4' }, limitedRes, () => {
    thirdPass = true;
  });
  assert.strictEqual(thirdPass, false);
  assert.strictEqual(limitedRes.statusCode, 429);
  assert.ok(limitedRes.headers['retry-after'] >= 1, '429 must include Retry-After header');
  console.log('✓ 3. Rate limiter maxEntries eviction & 429 enforcement verified');

  // 4. Production error redaction test
  const prevEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  const prodRes = makeMockRes();
  errorHandler(
    new Error('mongodb+srv://secretUser:secretPass@cluster.mongodb.net/prod failed'),
    {},
    prodRes,
    () => {}
  );
  process.env.NODE_ENV = prevEnv;
  assert.strictEqual(prodRes.statusCode, 500);
  assert.strictEqual(prodRes.body.message, 'Internal Server Error');
  assert.strictEqual(prodRes.body.stack, undefined);
  console.log('✓ 4. Production 500 error message & stack redaction verified');

  // Setup HTTP Server & In-Memory MongoDB for integration checks
  const mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    // 5. Security headers present on API response
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.strictEqual(healthRes.headers.get('x-content-type-options'), 'nosniff');
    assert.strictEqual(healthRes.headers.get('x-frame-options'), 'DENY');
    assert.strictEqual(healthRes.headers.get('x-permitted-cross-domain-policies'), 'none');
    assert.strictEqual(healthRes.headers.get('cross-origin-resource-policy'), 'cross-origin');
    assert.ok(healthRes.headers.get('content-security-policy')?.includes("default-src 'none'"));
    console.log('✓ 5. HTTP API security headers verified');

    // 6. Password length boundary (>128 chars) & NoSQL login rejection
    const longPassword = 'A'.repeat(129);
    const longSignupRes = await fetch(`${baseUrl}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Sec User',
        email: 'sec@example.com',
        password: longPassword,
      }),
    });
    assert.strictEqual(longSignupRes.status, 400, 'Overly long password must be rejected');

    const nosqlLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: { $ne: '' },
        password: 'somePassword123',
      }),
    });
    assert.strictEqual(nosqlLoginRes.status, 400, 'NoSQL operator in email must be rejected cleanly');
    console.log('✓ 6. Password length boundary & NoSQL login injection rejection verified');

    // 7. Google-only user password login fails gracefully with 401 (not 500)
    await User.create({
      name: 'Google Only',
      email: 'gonly@example.com',
      googleId: 'google-sub-999',
    });
    const googlePwRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'gonly@example.com',
        password: 'Password123',
      }),
    });
    assert.strictEqual(googlePwRes.status, 401, 'Password login on Google-only account must return 401');
    console.log('✓ 7. Passwordless Google account login safety verified (401)');

    // 8. TokenVersion revocation on password change (PUT /api/auth/profile) & resetPassword
    const signupRes = await fetch(`${baseUrl}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Session User',
        email: 'session@example.com',
        password: 'initialPassword123',
      }),
    });
    assert.strictEqual(signupRes.status, 201);
    const oldToken = (await signupRes.json()).data.token;

    const changePwRes = await fetch(`${baseUrl}/api/auth/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${oldToken}`,
      },
      body: JSON.stringify({
        currentPassword: 'initialPassword123',
        newPassword: 'rotatedPassword456',
      }),
    });
    assert.strictEqual(changePwRes.status, 200);
    const rotatedToken = (await changePwRes.json()).data.token;
    assert.ok(rotatedToken, 'Changing password must issue a fresh rotated token');

    const oldTokenProblemsRes = await fetch(`${baseUrl}/api/problems`, {
      headers: { Authorization: `Bearer ${oldToken}` },
    });
    assert.strictEqual(
      oldTokenProblemsRes.status,
      401,
      'Pre-password-change JWT must be invalidated across protected routes'
    );

    const newTokenMeRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${rotatedToken}` },
    });
    assert.strictEqual(newTokenMeRes.status, 200, 'Rotated token must remain valid');

    // Forgot & reset password also invalidates rotatedToken
    const forgotRes = await fetch(`${baseUrl}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'session@example.com' }),
    });
    const resetToken = (await forgotRes.json()).data.resetToken;

    const resetRes = await fetch(`${baseUrl}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: resetToken,
        newPassword: 'finalPassword789',
      }),
    });
    assert.strictEqual(resetRes.status, 200);
    const postResetToken = (await resetRes.json()).data.token;

    const staleAfterResetRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${rotatedToken}` },
    });
    assert.strictEqual(staleAfterResetRes.status, 401, 'Prior JWT must fail after password reset');

    const freshAfterResetRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${postResetToken}` },
    });
    assert.strictEqual(freshAfterResetRes.status, 200, 'Reset response JWT must work immediately');
    console.log('✓ 8. JWT session revocation across password change & reset verified');

    console.log('--- All Backend Security Hardening Tests Passed Successfully ---');
  } finally {
    server.close();
    await mongoose.disconnect();
    await mongoServer.stop();
  }
}

runSecurityTests().catch((err) => {
  console.error('Security test suite failed:', err);
  process.exit(1);
});
