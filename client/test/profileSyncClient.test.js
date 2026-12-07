import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { problemsApi } from '../src/api/problems.api.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('--- Running Client Connected Coding Profiles & Sync Tests ---');

// 1. Verify syncProfiles API helper exists
assert.strictEqual(typeof problemsApi.syncProfiles, 'function', 'problemsApi.syncProfiles must be a function');
console.log('✓ 1. problemsApi.syncProfiles contract verified');

// 2. Verify ProfilePage supports all 5 platforms & Sync trigger
const profilePath = path.resolve(__dirname, '../src/pages/ProfilePage.jsx');
const profileSrc = fs.readFileSync(profilePath, 'utf8');
for (const expected of [
  'LeetCode',
  'Codeforces',
  'GeeksforGeeks',
  'HackerRank',
  'GitHub',
  'Sync New Solves',
  'gfgHandle',
  'hackerrankHandle',
]) {
  assert.ok(profileSrc.includes(expected), `ProfilePage.jsx should include "${expected}"`);
}
console.log('✓ 2. ProfilePage 5-platform grid & sync controls verified');

// 3. Verify DashboardPage & ProblemsPage wire background syncProfiles cleanly
const dashboardSrc = fs.readFileSync(path.resolve(__dirname, '../src/pages/DashboardPage.jsx'), 'utf8');
const problemsSrc = fs.readFileSync(path.resolve(__dirname, '../src/pages/ProblemsPage.jsx'), 'utf8');
assert.ok(/problemsApi\s*\.\s*syncProfiles/.test(dashboardSrc), 'DashboardPage should sync connected profiles');
assert.ok(/problemsApi\s*\.\s*syncProfiles/.test(problemsSrc), 'ProblemsPage should sync connected profiles');
assert.ok(dashboardSrc.includes('gfgHandle') && dashboardSrc.includes('hackerrankHandle'), 'Dashboard share card includes all 5 handles');
console.log('✓ 3. DashboardPage & ProblemsPage auto-sync wiring verified');

console.log('--- All Client Connected Profiles & Sync Tests Passed ---');
