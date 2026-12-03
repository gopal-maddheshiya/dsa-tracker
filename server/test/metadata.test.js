const assert = require('assert');
const http = require('http');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.JWT_SECRET = 'test_secret_for_metadata_tests_12345';
process.env.NODE_ENV = 'test';

const app = require('../src/app');
const User = require('../src/models/User');
const { generateToken } = require('../src/utils/token');
const { extractProblemMetadata, normalizeDifficulty } = require('../src/services/metadataService');

async function runMetadataTests() {
  console.log('--- Starting Problem Metadata Auto-Fetch Test Suite ---');

  // 1. Unit Tests for difficulty normalizer
  assert.strictEqual(normalizeDifficulty('Easy'), 'easy');
  assert.strictEqual(normalizeDifficulty('BASIC'), 'easy');
  assert.strictEqual(normalizeDifficulty('Medium'), 'medium');
  assert.strictEqual(normalizeDifficulty('Hard'), 'hard');
  assert.strictEqual(normalizeDifficulty('unknown'), 'medium');
  console.log('✓ normalizeDifficulty unit tests passed');

  // 2. Unit Tests for metadata extraction
  // LeetCode live extraction
  const leetcodeRes = await extractProblemMetadata('https://leetcode.com/problems/two-sum/');
  assert.strictEqual(leetcodeRes.platform, 'leetcode');
  assert.strictEqual(leetcodeRes.title, 'Two Sum');
  assert.strictEqual(leetcodeRes.difficulty, 'easy');
  assert.ok(Array.isArray(leetcodeRes.topics) && leetcodeRes.topics.includes('Array'));
  console.log('✓ LeetCode metadata extraction verified');

  // Setup Server & In-Memory MongoDB for HTTP Endpoint Testing
  const mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const user = await User.create({
      name: 'Test Meta User',
      email: 'metauser@example.com',
      passwordHash: 'dummy_hash_meta',
    });
    const token = generateToken(user._id);

    // 3. Test: 401 when unauthorized
    const unauthRes = await fetch(`${baseUrl}/api/problems/fetch-metadata`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: 'https://leetcode.com/problems/two-sum/' }),
    });
    assert.strictEqual(unauthRes.status, 401, 'Must require auth');
    console.log('✓ Authentication guard verified (401 on missing auth)');

    // 4. Test: 400 when URL is missing
    const badUrlRes = await fetch(`${baseUrl}/api/problems/fetch-metadata`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ url: 'invalid-url' }),
    });
    assert.strictEqual(badUrlRes.status, 400, 'Must validate URL format');
    console.log('✓ URL validation verified (400 on malformed URL)');

    // 5. Test: 200 on valid LeetCode URL via API endpoint
    const validRes = await fetch(`${baseUrl}/api/problems/fetch-metadata`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ url: 'https://leetcode.com/problems/two-sum/' }),
    });
    assert.strictEqual(validRes.status, 200);
    const validBody = await validRes.json();
    assert.strictEqual(validBody.success, true);
    assert.strictEqual(validBody.data.title, 'Two Sum');
    assert.strictEqual(validBody.data.difficulty, 'easy');
    assert.strictEqual(validBody.data.platform, 'leetcode');
    console.log('✓ POST /api/problems/fetch-metadata HTTP 200 endpoint verified');

    // 6. Test: 422 on nonexistent problem slug
    const notFoundRes = await fetch(`${baseUrl}/api/problems/fetch-metadata`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ url: 'https://leetcode.com/problems/slug-that-does-not-exist-xyz12399/' }),
    });
    assert.strictEqual(notFoundRes.status, 422);
    const notFoundBody = await notFoundRes.json();
    assert.strictEqual(notFoundBody.success, false);
    console.log('✓ Nonexistent slug error handling verified (422)');

    // 7. Test: SSRF guard blocks private/loopback/metadata hosts
    for (const ssrfUrl of [
      'http://127.0.0.1:5000/api/health',
      'http://169.254.169.254/latest/meta-data/',
      'http://localhost:8080/admin',
    ]) {
      const ssrfRes = await fetch(`${baseUrl}/api/problems/fetch-metadata`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ url: ssrfUrl }),
      });
      assert.ok(
        ssrfRes.status === 400 || ssrfRes.status === 422,
        `SSRF target ${ssrfUrl} must be blocked (got ${ssrfRes.status})`
      );
    }
    console.log('✓ SSRF private/loopback/metadata host guard verified');

    console.log('--- All Problem Metadata Tests Passed Successfully ---');
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
    await mongoServer.stop();
  }
}

if (require.main === module) {
  runMetadataTests().catch((err) => {
    console.error('Metadata test suite failed:', err);
    process.exit(1);
  });
}

module.exports = runMetadataTests;

