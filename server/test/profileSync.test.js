const assert = require('assert');
const http = require('http');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.JWT_SECRET = 'profile_sync_test_secret_1234567890';
process.env.NODE_ENV = 'test';

const app = require('../src/app');
const User = require('../src/models/User');
const Problem = require('../src/models/Problem');
const Attempt = require('../src/models/Attempt');
const { syncUserProfiles, verifyExternalHandle } = require('../src/services/profileSyncService');

async function runProfileSyncTests() {
  console.log('--- Starting Connected Coding Profiles & Auto-Sync Test Suite ---');

  const mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    // 1. Signup fresh user
    const signupRes = await fetch(`${baseUrl}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Sync Tester',
        email: 'synctester@example.com',
        password: 'securePassword123',
      }),
    });
    assert.strictEqual(signupRes.status, 201);
    const { token } = (await signupRes.json()).data;

    // 2. Unauthenticated sync call returns 401
    const unauthSyncRes = await fetch(`${baseUrl}/api/problems/sync-profiles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });
    assert.strictEqual(unauthSyncRes.status, 401);
    console.log('✓ 1. Authentication guard on POST /api/problems/sync-profiles verified');

    // 3. Partial index allows multiple manual attempts without externalId
    const userDoc = await User.findOne({ email: 'synctester@example.com' });
    const manualProblem = await Problem.create({
      userId: userDoc._id,
      title: 'Manual Two Sum',
      platform: 'leetcode',
      link: 'https://leetcode.com/problems/manual-two-sum/',
      topics: ['Array'],
      difficulty: 'easy',
    });
    await Attempt.create({ problemId: manualProblem._id, userId: userDoc._id, status: 'struggled' });
    await Attempt.create({ problemId: manualProblem._id, userId: userDoc._id, status: 'solved' });
    const manualAttempts = await Attempt.find({ problemId: manualProblem._id });
    assert.strictEqual(manualAttempts.length, 2, 'Manual attempts without externalId must never collide');
    console.log('✓ 2. Attempt partial unique index preserves multiple manual attempts');

    // 4. Reject invalid handle characters via PUT /api/auth/profile
    const badHandleRes = await fetch(`${baseUrl}/api/auth/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ gfgHandle: 'bad/handle?query=1' }),
    });
    assert.strictEqual(badHandleRes.status, 400);
    console.log('✓ 3. Malformed coding profile handles rejected with 400');

    // 5. Save all 5 handles via PUT /api/auth/profile & verify connectedAt watermark
    const saveProfilesRes = await fetch(`${baseUrl}/api/auth/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        leetcodeHandle: 'gopal_lc',
        codeforcesHandle: 'gopal_cf',
        gfgHandle: 'gopal_gfg',
        hackerrankHandle: 'gopal_hr',
        githubHandle: 'gopal_gh',
      }),
    });
    assert.strictEqual(saveProfilesRes.status, 200);
    const savedUser = (await saveProfilesRes.json()).data.user;
    assert.strictEqual(savedUser.leetcodeHandle, 'gopal_lc');
    assert.strictEqual(savedUser.codeforcesHandle, 'gopal_cf');
    assert.strictEqual(savedUser.gfgHandle, 'gopal_gfg');
    assert.strictEqual(savedUser.hackerrankHandle, 'gopal_hr');
    assert.strictEqual(savedUser.githubHandle, 'gopal_gh');
    assert.ok(savedUser.profileSync.leetcode.connectedAt, 'LeetCode connectedAt must be set');
    assert.ok(savedUser.profileSync.codeforces.connectedAt, 'Codeforces connectedAt must be set');
    console.log('✓ 4. All 5 platform handles + post-connection watermarks saved');

    // 6. verifyExternalHandle catches definitively nonexistent LeetCode/Codeforces handles
    const invalidLc = await verifyExternalHandle('leetcode', 'nobody_xyz', {
      fetcher: async () => ({ ok: true, status: 200, data: { data: { matchedUser: null } } }),
    });
    assert.strictEqual(invalidLc.valid, false);
    const invalidCf = await verifyExternalHandle('codeforces', 'nobody_cf', {
      fetcher: async () => ({
        ok: false,
        status: 400,
        data: { status: 'FAILED', comment: 'handles: User with handle nobody_cf not found' },
      }),
    });
    assert.strictEqual(invalidCf.valid, false);
    const offlineLc = await verifyExternalHandle('leetcode', 'gopal_lc', {
      fetcher: async () => {
        throw new Error('Network timeout');
      },
    });
    assert.strictEqual(offlineLc.valid, true, 'Upstream timeouts should degrade gracefully');
    console.log('✓ 5. External handle verifier rejects nonexistent users & handles outages gracefully');

    // 7. syncUserProfiles ignores solves BEFORE connectedAt and logs only solves AFTER connectedAt
    const lcConnectedSec = Math.floor(
      new Date(savedUser.profileSync.leetcode.connectedAt).getTime() / 1000
    );
    const cfConnectedSec = Math.floor(
      new Date(savedUser.profileSync.codeforces.connectedAt).getTime() / 1000
    );

    const mockLcSubmissions = [
      // Past submission (MUST be ignored!)
      {
        id: 'lc_old_1',
        title: 'Old Historical Problem',
        titleSlug: 'old-historical-problem',
        timestamp: String(lcConnectedSec - 3600),
      },
      // New submission after connectedAt (MUST be logged!)
      {
        id: 'lc_new_1',
        title: 'Best Time to Buy and Sell Stock',
        titleSlug: 'best-time-to-buy-and-sell-stock',
        timestamp: String(lcConnectedSec + 60),
      },
    ];

    const mockCfSubmissions = [
      // Past OK submission (MUST be ignored!)
      {
        id: 9001,
        creationTimeSeconds: cfConnectedSec - 500,
        verdict: 'OK',
        problem: { contestId: 100, index: 'A', name: 'Old CF Problem', rating: 800, tags: ['math'] },
      },
      // New WRONG_ANSWER submission (MUST be ignored!)
      {
        id: 9002,
        creationTimeSeconds: cfConnectedSec + 30,
        verdict: 'WRONG_ANSWER',
        problem: { contestId: 1900, index: 'B', name: 'Failed Attempt CF', rating: 1300, tags: ['dp'] },
      },
      // New OK submission (MUST be logged!)
      {
        id: 9003,
        creationTimeSeconds: cfConnectedSec + 90,
        verdict: 'OK',
        problem: { contestId: 1900, index: 'C', name: 'Fresh CF Solve', rating: 1900, tags: ['trees', 'dfs'] },
      },
    ];

    const syncResult1 = await syncUserProfiles(userDoc._id, {
      force: true,
      fetchLeetCodeList: async () => mockLcSubmissions,
      fetchLeetCodeMeta: async (slug) => ({
        platform: 'leetcode',
        title: 'Best Time to Buy and Sell Stock',
        difficulty: 'easy',
        topics: ['Array', 'Dynamic Programming'],
        link: `https://leetcode.com/problems/${slug}/`,
      }),
      fetchCodeforcesList: async () => mockCfSubmissions,
    });

    assert.strictEqual(syncResult1.syncedProblemsCount, 2);
    assert.strictEqual(syncResult1.syncedAttemptsCount, 2);

    const syncedOld = await Problem.findOne({ userId: userDoc._id, title: 'Old Historical Problem' });
    const syncedFailed = await Problem.findOne({ userId: userDoc._id, title: /Failed Attempt CF/ });
    assert.strictEqual(syncedOld, null, 'Historical LeetCode problem before connectedAt must never be imported');
    assert.strictEqual(syncedFailed, null, 'Non-OK Codeforces verdict must not be logged as solved');

    const syncedLc = await Problem.findOne({ userId: userDoc._id, title: 'Best Time to Buy and Sell Stock' });
    assert.ok(syncedLc, 'New LeetCode solve must be created');
    assert.strictEqual(syncedLc.difficulty, 'easy');
    assert.deepStrictEqual(syncedLc.topics, ['Array', 'Dynamic Programming']);

    const syncedCf = await Problem.findOne({ userId: userDoc._id, title: 'C. Fresh CF Solve' });
    assert.ok(syncedCf, 'New Codeforces OK solve must be created');
    assert.strictEqual(syncedCf.difficulty, 'hard');
    assert.strictEqual(syncedCf.platform, 'other');
    console.log('✓ 6. Post-connection watermark excludes old solves & non-OK attempts while auto-logging new solves');

    // 8. Re-running sync with identical submissions creates 0 duplicates
    const syncResult2 = await syncUserProfiles(userDoc._id, {
      force: true,
      fetchLeetCodeList: async () => mockLcSubmissions,
      fetchLeetCodeMeta: async () => {
        throw new Error('Should not re-fetch metadata for existing problem');
      },
      fetchCodeforcesList: async () => mockCfSubmissions,
    });
    assert.strictEqual(syncResult2.syncedProblemsCount, 0);
    assert.strictEqual(syncResult2.syncedAttemptsCount, 0);

    // Solving an existing problem a 2nd time later adds a 2nd Attempt without duplicating Problem
    const syncResult3 = await syncUserProfiles(userDoc._id, {
      force: true,
      fetchLeetCodeList: async () => [
        ...mockLcSubmissions,
        {
          id: 'lc_new_2',
          title: 'Best Time to Buy and Sell Stock',
          titleSlug: 'best-time-to-buy-and-sell-stock',
          timestamp: String(lcConnectedSec + 300),
        },
      ],
      fetchCodeforcesList: async () => mockCfSubmissions,
    });
    assert.strictEqual(syncResult3.syncedProblemsCount, 0, 'Existing problem should be reused');
    assert.strictEqual(syncResult3.syncedAttemptsCount, 1, 'New submission ID should append attempt');
    const stockAttempts = await Attempt.find({ userId: userDoc._id, problemId: syncedLc._id });
    assert.strictEqual(stockAttempts.length, 2);
    console.log('✓ 7. Idempotent deduplication and repeat-solve attempt appending verified');

    // 9. Clearing handle resets connectedAt & POST /api/problems/sync-profiles works cleanly
    const clearRes = await fetch(`${baseUrl}/api/auth/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ leetcodeHandle: '', codeforcesHandle: '' }),
    });
    assert.strictEqual(clearRes.status, 200);
    const clearedUser = (await clearRes.json()).data.user;
    assert.strictEqual(clearedUser.profileSync.leetcode.connectedAt, null);
    assert.strictEqual(clearedUser.profileSync.codeforces.connectedAt, null);

    const httpSyncRes = await fetch(`${baseUrl}/api/problems/sync-profiles`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({}),
    });
    assert.strictEqual(httpSyncRes.status, 200);
    const httpSyncData = (await httpSyncRes.json()).data;
    assert.strictEqual(httpSyncData.platforms.leetcode.status, 'unlinked');
    assert.strictEqual(httpSyncData.platforms.codeforces.status, 'unlinked');
    console.log('✓ 8. Handle disconnect reset & POST /api/problems/sync-profiles HTTP flow verified');

    console.log('--- All Connected Coding Profiles & Auto-Sync Tests Passed Successfully ---');
  } finally {
    server.close();
    await mongoose.disconnect();
    await mongoServer.stop();
  }
}

runProfileSyncTests().catch((err) => {
  console.error('Profile sync test suite failed:', err);
  process.exit(1);
});
