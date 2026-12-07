const assert = require('assert');
const http = require('http');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.JWT_SECRET = 'option_a_regression_secret_123456';
process.env.NODE_ENV = 'test';

const app = require('../src/app');
const User = require('../src/models/User');
const Problem = require('../src/models/Problem');
const Attempt = require('../src/models/Attempt');
const { generateToken } = require('../src/utils/token');

async function runOptionATests() {
  console.log('--- Starting Option A Reliability & Accuracy Tests ---');

  const mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    const user = await User.create({
      name: 'Option A User',
      email: 'optiona@example.com',
      passwordHash: 'hash_opt_a',
      reviewPreset: 'aggressive',
    });
    const token = generateToken(user._id, undefined, 0);

    const pUnattempted = await Problem.create({
      userId: user._id,
      title: 'Binary Search',
      platform: 'leetcode',
      link: 'https://leetcode.com/problems/binary-search/',
      topics: ['Binary Search'],
      difficulty: 'easy',
    });

    const pMulti = await Problem.create({
      userId: user._id,
      title: 'Coin Change',
      platform: 'gfg',
      link: 'https://www.geeksforgeeks.org/problems/coin-change/',
      topics: ['Dynamic Programming'],
      difficulty: 'medium',
    });

    // Only 1st attempt timed at 25m, status=solved (0 repeat attempts!)
    await Attempt.create({
      problemId: pMulti._id,
      userId: user._id,
      status: 'solved',
      timeTakenMinutes: 25,
      attemptedAt: new Date(Date.now() - 3 * 86400000),
    });

    // 1. /api/problems returns accurate attemptCount + supports ?status=not_attempted
    const allRes = await fetch(`${baseUrl}/api/problems`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const allProblems = (await allRes.json()).data.problems;
    const unattemptedRow = allProblems.find((p) => p.id === pUnattempted._id.toString());
    const multiRow = allProblems.find((p) => p.id === pMulti._id.toString());
    assert.strictEqual(unattemptedRow.attemptCount, 0);
    assert.strictEqual(multiRow.attemptCount, 1);

    const notAttemptedRes = await fetch(`${baseUrl}/api/problems?status=not_attempted`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const notAttemptedList = (await notAttemptedRes.json()).data.problems;
    assert.strictEqual(notAttemptedList.length, 1);
    assert.strictEqual(notAttemptedList[0].id, pUnattempted._id.toString());
    console.log('✓ 1. /api/problems attemptCount & status=not_attempted verified');

    // 2. /api/analytics/revision-queue includes platform & link and honors ?limit=
    const queueRes = await fetch(`${baseUrl}/api/analytics/revision-queue?limit=50`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const queue = (await queueRes.json()).data.queue;
    assert.strictEqual(queue.length, 1);
    assert.strictEqual(queue[0].platform, 'gfg');
    assert.strictEqual(queue[0].link, 'https://www.geeksforgeeks.org/problems/coin-change/');
    console.log('✓ 2. /api/analytics/revision-queue projects platform & link cleanly');

    // 3. /api/analytics/advanced returns retentionRatePct: null when repeatAttemptsTotal === 0
    // and excludes struggled attempts from avgSolveTimeMinutes
    await Attempt.create({
      problemId: pUnattempted._id,
      userId: user._id,
      status: 'struggled',
      timeTakenMinutes: 95,
      attemptedAt: new Date(Date.now() - 86400000),
    });

    const advRes = await fetch(`${baseUrl}/api/analytics/advanced?scope=all`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const advData = (await advRes.json()).data;
    assert.strictEqual(
      advData.accuracyMetrics.retentionRatePct,
      null,
      'retentionRatePct must be null when zero repeat reviews exist'
    );
    assert.strictEqual(
      advData.timeStats.avgTimeMinutes,
      25,
      'avgTimeMinutes must average solved attempts cleanly without mixing 95m struggled attempt'
    );
    console.log('✓ 3. Analytics null retentionRatePct & solved-only solve speed verified');

    console.log('--- All Option A Backend Tests Passed Successfully ---');
  } finally {
    server.close();
    await mongoose.disconnect();
    await mongo.stop();
  }
}

runOptionATests().catch((err) => {
  console.error('Option A tests failed:', err);
  process.exit(1);
});
