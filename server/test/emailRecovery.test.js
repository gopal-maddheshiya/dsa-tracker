const assert = require('assert');
const http = require('http');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.JWT_SECRET = 'option_b_email_oauth_secret_123456';
process.env.NODE_ENV = 'test';

const app = require('../src/app');
const User = require('../src/models/User');
const {
  buildResetEmailContent,
  sendPasswordResetEmail,
  isEmailConfigured,
} = require('../src/services/emailService');

async function runOptionBTests() {
  console.log('--- Starting Option B Email Recovery, OAuth & Readiness Test Suite ---');

  // 1. HTML escaping & reset email builder unit tests
  const emailContent = buildResetEmailContent({
    userName: '<script>alert(1)</script>Ada',
    resetUrl: 'https://dsa-tracker-gopal.vercel.app/reset-password?token=abc123',
  });
  assert.ok(!emailContent.html.includes('<script>'), 'User name in HTML email must be escaped');
  assert.ok(emailContent.html.includes('https://dsa-tracker-gopal.vercel.app/reset-password?token=abc123'));
  assert.ok(emailContent.text.includes('abc123'));

  // Injectable sender transport works cleanly
  let deliveredPayload = null;
  await sendPasswordResetEmail(
    { toEmail: 'ada@example.com', userName: 'Ada', resetUrl: 'https://example.com/reset?token=xyz' },
    {
      sender: async (payload) => {
        deliveredPayload = payload;
        return { provider: 'mock' };
      },
    }
  );
  assert.strictEqual(deliveredPayload.toEmail, 'ada@example.com');
  console.log('✓ 1. emailService HTML escaping & reset email transport verified');

  const mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const prevEnv = process.env.NODE_ENV;
  const prevResend = process.env.RESEND_API_KEY;
  const prevSmtpHost = process.env.SMTP_HOST;
  const prevGoogleId = process.env.GOOGLE_CLIENT_ID;
  const origFetch = global.fetch;

  try {
    // 2. /api/health/ready reports 200 when connected
    const readyRes = await origFetch(`${baseUrl}/api/health/ready`);
    assert.strictEqual(readyRes.status, 200);
    const readyData = await readyRes.json();
    assert.strictEqual(readyData.dbConnected, true);
    console.log('✓ 2. GET /api/health/ready returns 200 when connected');

    await User.create({
      name: 'Recovery User',
      email: 'recover@example.com',
      passwordHash: 'hash_val_123',
    });

    // 3. In production without email provider, forgot-password fails transparently with 503 EMAIL_NOT_CONFIGURED
    delete process.env.RESEND_API_KEY;
    delete process.env.SMTP_HOST;
    process.env.NODE_ENV = 'production';
    assert.strictEqual(isEmailConfigured(), false);

    const noMailerRes = await origFetch(`${baseUrl}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'recover@example.com' }),
    });
    assert.strictEqual(noMailerRes.status, 503);
    const noMailerBody = await noMailerRes.json();
    assert.strictEqual(noMailerBody.code, 'EMAIL_NOT_CONFIGURED');
    console.log('✓ 3. Production forgot-password returns 503 EMAIL_NOT_CONFIGURED when unconfigured');

    // 4. With RESEND_API_KEY configured in production, forgot-password dispatches email without returning resetToken
    process.env.RESEND_API_KEY = 're_test_mock_key';
    let resendCalls = 0;
    let lastResendBody = null;

    global.fetch = async (url, opts) => {
      if (String(url) === 'https://api.resend.com/emails') {
        resendCalls += 1;
        lastResendBody = JSON.parse(opts.body);
        return { ok: true, status: 200, text: async () => '{"id":"msg_1"}' };
      }
      return origFetch(url, opts);
    };

    const prodForgotRes = await origFetch(`${baseUrl}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'recover@example.com' }),
    });
    assert.strictEqual(prodForgotRes.status, 200);
    const prodForgotBody = await prodForgotRes.json();
    assert.strictEqual(prodForgotBody.data, undefined, 'Production response must never expose resetToken');
    assert.strictEqual(resendCalls, 1, 'Existing account triggers 1 transactional email');
    assert.deepStrictEqual(lastResendBody.to, ['recover@example.com']);
    assert.ok(lastResendBody.html.includes('/reset-password?token='));

    // Nonexistent email still returns generic 200 without sending email
    const fakeForgotRes = await origFetch(`${baseUrl}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'missing@example.com' }),
    });
    assert.strictEqual(fakeForgotRes.status, 200);
    assert.strictEqual(resendCalls, 1, 'Nonexistent email must not send email');
    console.log('✓ 4. Production Resend password recovery dispatches email safely without enumeration');

    // 5. Production Google OAuth strictly enforces GOOGLE_CLIENT_ID
    delete process.env.GOOGLE_CLIENT_ID;
    const missingClientIdRes = await origFetch(`${baseUrl}/api/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credential: 'fake-id-token' }),
    });
    assert.strictEqual(missingClientIdRes.status, 503, 'Missing GOOGLE_CLIENT_ID in prod must return 503');

    process.env.GOOGLE_CLIENT_ID = 'expected-client.apps.googleusercontent.com';
    global.fetch = async (url, opts) => {
      if (String(url).includes('oauth2.googleapis.com/tokeninfo')) {
        const isWrongAud = String(url).includes('wrong-aud-token');
        return {
          ok: true,
          status: 200,
          json: async () => ({
            sub: 'google-sub-777',
            email: 'oauth@example.com',
            email_verified: true,
            name: 'OAuth User',
            aud: isWrongAud
              ? 'other-app.apps.googleusercontent.com'
              : 'expected-client.apps.googleusercontent.com',
          }),
        };
      }
      return origFetch(url, opts);
    };

    const wrongAudRes = await origFetch(`${baseUrl}/api/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credential: 'wrong-aud-token' }),
    });
    assert.strictEqual(wrongAudRes.status, 401, 'Wrong Google audience must be rejected with 401');

    const validAudRes = await origFetch(`${baseUrl}/api/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credential: 'good-aud-token' }),
    });
    assert.strictEqual(validAudRes.status, 200, 'Matching Google audience must log in cleanly');
    console.log('✓ 5. Production GOOGLE_CLIENT_ID strict enforcement & aud validation verified');

    console.log('--- All Option B Email Recovery, OAuth & Readiness Tests Passed Successfully ---');
  } finally {
    global.fetch = origFetch;
    process.env.NODE_ENV = prevEnv;
    if (prevResend === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = prevResend;
    if (prevSmtpHost === undefined) delete process.env.SMTP_HOST;
    else process.env.SMTP_HOST = prevSmtpHost;
    if (prevGoogleId === undefined) delete process.env.GOOGLE_CLIENT_ID;
    else process.env.GOOGLE_CLIENT_ID = prevGoogleId;

    server.close();
    await mongoose.disconnect();
    await mongo.stop();
  }
}

runOptionBTests().catch((err) => {
  console.error('Option B test suite failed:', err);
  process.exit(1);
});
