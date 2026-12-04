import assert from 'assert';
import fs from 'fs';
import path from 'path';
import {
  buildShareSummaryText,
  buildTwitterShareUrl,
  buildLinkedInShareUrl,
} from '../src/lib/shareCardCanvas.js';
import {
  formatElapsedClock,
  getTargetMinutesForDifficulty,
} from '../src/lib/revisionUtils.js';

function runPhase2And3Tests() {
  console.log('--- Running Share Card & Focus Timer Unit Tests ---');

  // 1. Share Summary formatting
  const summaryFull = buildShareSummaryText({
    solvedCount: 42,
    totalProblems: 75,
    streak: 14,
    accuracy: 78,
    totalHours: '32.5',
  });
  assert.ok(summaryFull.includes('42/75 DSA problems solved'), 'Summary must include solved/total count');
  assert.ok(summaryFull.includes('14-day streak'), 'Summary must include streak when > 0');
  assert.ok(summaryFull.includes('78% solve accuracy'), 'Summary must include accuracy');
  assert.ok(summaryFull.includes('32.5h focused practice'), 'Summary must include focus hours');
  assert.ok(summaryFull.includes('https://dsa-tracker-gopal.vercel.app'), 'Summary must include live URL');

  const summaryMinimal = buildShareSummaryText({ solvedCount: 5 });
  assert.ok(summaryMinimal.includes('5 DSA problems solved'));
  assert.ok(!summaryMinimal.includes('streak'));

  const twitterUrl = buildTwitterShareUrl({ solvedCount: 10, totalProblems: 20 });
  assert.ok(twitterUrl.startsWith('https://twitter.com/intent/tweet?text='));
  assert.ok(buildLinkedInShareUrl().includes(encodeURIComponent('https://dsa-tracker-gopal.vercel.app')));
  console.log('✓ Share Card caption & social intent URLs verified');

  // 2. Focus Timer pure helpers
  assert.strictEqual(formatElapsedClock(0), '00:00');
  assert.strictEqual(formatElapsedClock(65), '01:05');
  assert.strictEqual(formatElapsedClock(3605), '60:05');
  assert.strictEqual(formatElapsedClock(-10), '00:00');

  assert.strictEqual(getTargetMinutesForDifficulty('easy'), 15);
  assert.strictEqual(getTargetMinutesForDifficulty('Medium'), 30);
  assert.strictEqual(getTargetMinutesForDifficulty('HARD'), 50);
  console.log('✓ FocusTimerBar clock formatting & difficulty pace budgets verified');

  // 3. Integration contracts
  const clientRoot = path.resolve('.');
  const profileSrc = fs.readFileSync(path.join(clientRoot, 'src/pages/ProfilePage.jsx'), 'utf8');
  const dashboardSrc = fs.readFileSync(path.join(clientRoot, 'src/pages/DashboardPage.jsx'), 'utf8');
  assert.ok(profileSrc.includes('<ShareProgressModal') && profileSrc.includes('Share Card'));
  assert.ok(dashboardSrc.includes('<ShareProgressModal') && dashboardSrc.includes('Share2'));
  console.log('✓ Profile & Dashboard ShareProgressModal wiring verified');

  console.log('--- All Share Card & Focus Timer Tests Passed ---');
}

runPhase2And3Tests();
