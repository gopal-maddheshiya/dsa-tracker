/**
 * Coding Profile Verification & Post-Connection Auto-Sync Service
 * Supports verifying public handles and automatically logging newly solved problems
 * from LeetCode and Codeforces strictly AFTER each profile's connectedAt watermark.
 */

const User = require('../models/User');
const Problem = require('../models/Problem');
const Attempt = require('../models/Attempt');
const { fetchLeetCodeBySlug, readBoundedJson } = require('./metadataService');

const HANDLE_REGEX = /^[a-zA-Z0-9._-]{1,64}$/;
const SYNC_COOLDOWN_MS = 30 * 1000;
const API_TIMEOUT_MS = 7000;
const META_BATCH_SIZE = 4;

// Per-user in-process lock prevents concurrent duplicate Problem/Attempt writes
const activeSyncLocks = new Map();

const LEETCODE_GRAPHQL_URL = 'https://leetcode.com/graphql';
const DEFAULT_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  Accept: 'application/json',
};

function isValidHandleFormat(handle) {
  return typeof handle === 'string' && HANDLE_REGEX.test(handle.trim());
}

function normalizeTextKey(val) {
  return String(val || '').trim().toLowerCase().replace(/\/+$/, '');
}

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = API_TIMEOUT_MS) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    const data = await readBoundedJson(response);
    return { ok: response.ok, status: response.status, data };
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Verifies whether a LeetCode or Codeforces handle exists publicly.
 * Returns { valid: true } if confirmed or if upstream is temporarily unavailable,
 * and { valid: false, message } only when the platform explicitly reports non-existence.
 */
async function verifyExternalHandle(platform, rawHandle, options = {}) {
  const handle = typeof rawHandle === 'string' ? rawHandle.trim() : '';
  if (!handle) {
    return { valid: true };
  }

  if (!isValidHandleFormat(handle)) {
    return {
      valid: false,
      message: `${platform === 'leetcode' ? 'LeetCode' : 'Codeforces'} handle may only contain letters, numbers, '.', '_', or '-'.`,
    };
  }

  // Skip outbound verification in test unless explicitly supplied with a mock fetcher
  if (process.env.NODE_ENV === 'test' && !options.fetcher) {
    return { valid: true, skipped: true };
  }

  const doFetch = options.fetcher || fetchJsonWithTimeout;

  try {
    if (platform === 'leetcode') {
      const query = `
        query userPublicProfile($username: String!) {
          matchedUser(username: $username) {
            username
          }
        }
      `;
      const res = await doFetch(LEETCODE_GRAPHQL_URL, {
        method: 'POST',
        headers: {
          ...DEFAULT_HEADERS,
          'Content-Type': 'application/json',
          Referer: 'https://leetcode.com',
        },
        body: JSON.stringify({ query, variables: { username: handle } }),
      });

      if (res.ok && res.data?.data && res.data.data.matchedUser === null) {
        return {
          valid: false,
          message: `LeetCode user "${handle}" was not found. Please verify your username.`,
        };
      }
      return { valid: true };
    }

    if (platform === 'codeforces') {
      const res = await doFetch(
        `https://codeforces.com/api/user.info?handles=${encodeURIComponent(handle)}`,
        { headers: DEFAULT_HEADERS }
      );
      if (
        res.data?.status === 'FAILED' &&
        typeof res.data?.comment === 'string' &&
        res.data.comment.toLowerCase().includes('not found')
      ) {
        return {
          valid: false,
          message: `Codeforces handle "${handle}" was not found. Please verify your handle.`,
        };
      }
      return { valid: true };
    }

    return { valid: true };
  } catch {
    // Do not block profile saves if upstream platform is unreachable or throttling
    return { valid: true, skipped: true };
  }
}

async function fetchLeetCodeRecentAccepted(username, doFetch = fetchJsonWithTimeout) {
  const query = `
    query recentAcSubmissions($username: String!, $limit: Int!) {
      recentAcSubmissionList(username: $username, limit: $limit) {
        id
        title
        titleSlug
        timestamp
      }
    }
  `;

  const res = await doFetch(LEETCODE_GRAPHQL_URL, {
    method: 'POST',
    headers: {
      ...DEFAULT_HEADERS,
      'Content-Type': 'application/json',
      Referer: 'https://leetcode.com',
    },
    body: JSON.stringify({
      query,
      variables: { username, limit: 20 },
    }),
  });

  if (!res.ok || !res.data?.data) {
    throw new Error(`LeetCode API returned status ${res.status || 'unknown'}`);
  }

  const list = res.data.data.recentAcSubmissionList;
  return Array.isArray(list) ? list : [];
}

async function fetchCodeforcesSubmissions(handle, doFetch = fetchJsonWithTimeout) {
  const res = await doFetch(
    `https://codeforces.com/api/user.status?handle=${encodeURIComponent(handle)}&from=1&count=25`,
    { headers: DEFAULT_HEADERS }
  );

  if (!res.ok || res.data?.status !== 'OK' || !Array.isArray(res.data.result)) {
    throw new Error(res.data?.comment || `Codeforces API returned status ${res.status || 'unknown'}`);
  }

  return res.data.result;
}

function mapCodeforcesDifficulty(rating) {
  if (typeof rating === 'number') {
    if (rating < 1200) return 'easy';
    if (rating > 1800) return 'hard';
  }
  return 'medium';
}

function buildCodeforcesLink(problem) {
  if (problem?.contestId && problem?.index) {
    const base = problem.contestId >= 100000 ? 'gym' : 'problemset/problem';
    return base === 'gym'
      ? `https://codeforces.com/gym/${problem.contestId}/problem/${encodeURIComponent(problem.index)}`
      : `https://codeforces.com/problemset/problem/${problem.contestId}/${encodeURIComponent(problem.index)}`;
  }
  return 'https://codeforces.com/problemset';
}

async function resolveOrCreateProblem({ userId, problemLookup, meta }) {
  const normLink = normalizeTextKey(meta.link);
  const normTitle = normalizeTextKey(meta.title);

  let problem = problemLookup.byLink.get(normLink) || problemLookup.byTitle.get(normTitle);
  if (problem) {
    return { problem, created: false };
  }

  const safeTopics =
    Array.isArray(meta.topics) && meta.topics.length > 0
      ? meta.topics.slice(0, 20).map((t) => String(t).trim().slice(0, 80)).filter(Boolean)
      : ['Algorithms'];

  problem = await Problem.create({
    userId,
    title: String(meta.title || 'Untitled Problem').trim().slice(0, 240),
    platform: meta.platform || 'other',
    link: meta.link,
    topics: safeTopics.length > 0 ? safeTopics : ['Algorithms'],
    difficulty: ['easy', 'medium', 'hard'].includes(meta.difficulty) ? meta.difficulty : 'medium',
  });

  problemLookup.byLink.set(normLink, problem);
  problemLookup.byTitle.set(normTitle, problem);
  return { problem, created: true };
}

async function createAttemptIfAbsent({ userId, problemId, attemptedAt, externalId, notes }) {
  try {
    await Attempt.create({
      problemId,
      userId,
      status: 'solved',
      approach: 'optimal',
      timeTakenMinutes: null,
      code: '',
      notes,
      attemptedAt,
      externalId,
    });
    return true;
  } catch (err) {
    // Duplicate externalId (already synced earlier or concurrent race)
    if (err.code === 11000) {
      return false;
    }
    throw err;
  }
}

/**
 * Syncs newly accepted submissions for the user's connected LeetCode & Codeforces handles,
 * strictly enforcing each platform's connectedAt timestamp watermark so older solves are excluded.
 */
async function syncUserProfiles(userId, options = {}) {
  const lockKey = String(userId);
  if (activeSyncLocks.has(lockKey)) {
    return activeSyncLocks.get(lockKey);
  }

  const workPromise = runSyncUserProfiles(userId, options).finally(() => {
    activeSyncLocks.delete(lockKey);
  });
  activeSyncLocks.set(lockKey, workPromise);
  return workPromise;
}

async function runSyncUserProfiles(userId, options = {}) {
  const user = await User.findById(userId);
  if (!user) {
    const err = new Error('User account no longer exists');
    err.statusCode = 401;
    throw err;
  }

  const force = Boolean(options.force);
  const fetchLeetCodeList = options.fetchLeetCodeList || fetchLeetCodeRecentAccepted;
  const fetchLeetCodeMeta = options.fetchLeetCodeMeta || fetchLeetCodeBySlug;
  const fetchCodeforcesList = options.fetchCodeforcesList || fetchCodeforcesSubmissions;

  if (!user.profileSync) {
    user.profileSync = { leetcode: {}, codeforces: {} };
  }

  const now = new Date();
  const lcHandle = isValidHandleFormat(user.leetcodeHandle) ? user.leetcodeHandle.trim() : '';
  const cfHandle = isValidHandleFormat(user.codeforcesHandle) ? user.codeforcesHandle.trim() : '';

  const summary = {
    syncedProblemsCount: 0,
    syncedAttemptsCount: 0,
    createdProblems: [],
    platforms: {
      leetcode: { status: lcHandle ? 'idle' : 'unlinked', added: 0 },
      codeforces: { status: cfHandle ? 'idle' : 'unlinked', added: 0 },
    },
  };

  if (!lcHandle && !cfHandle) {
    return summary;
  }

  // Load user's existing problems once for fast O(1) matching by link/title
  const existingProblems = await Problem.find({ userId }).select('_id title link platform').lean();
  const problemLookup = {
    byLink: new Map(),
    byTitle: new Map(),
  };
  for (const p of existingProblems) {
    problemLookup.byLink.set(normalizeTextKey(p.link), p);
    problemLookup.byTitle.set(normalizeTextKey(p.title), p);
  }

  // 1. Sync LeetCode
  if (lcHandle) {
    const lcSync = user.profileSync.leetcode || {};
    if (!lcSync.connectedAt) {
      // First-time baseline initialization for legacy handles: never import prior history
      const lcState = { connectedAt: now, lastSyncedAt: now, lastError: '' };
      await User.updateOne(
        { _id: userId, leetcodeHandle: user.leetcodeHandle },
        { $set: { 'profileSync.leetcode': lcState } }
      );
      summary.platforms.leetcode = {
        status: 'initialized',
        added: 0,
        connectedAt: now,
        lastSyncedAt: now,
      };
    } else if (
      !force &&
      lcSync.lastSyncedAt &&
      now.getTime() - new Date(lcSync.lastSyncedAt).getTime() < SYNC_COOLDOWN_MS
    ) {
      summary.platforms.leetcode = {
        status: 'cooldown',
        added: 0,
        connectedAt: lcSync.connectedAt,
        lastSyncedAt: lcSync.lastSyncedAt,
      };
    } else {
      const connectedAtMs = new Date(lcSync.connectedAt).getTime();
      try {
        const recentSubs = await fetchLeetCodeList(lcHandle);
        const candidates = recentSubs
          .map((sub) => {
            const tsSec = Number(sub?.timestamp);
            const submittedAtMs = Number.isFinite(tsSec) ? tsSec * 1000 : 0;
            return {
              id: String(sub?.id || '').trim(),
              title: String(sub?.title || '').trim(),
              titleSlug: String(sub?.titleSlug || '').trim().toLowerCase(),
              submittedAtMs,
            };
          })
          .filter((s) => s.id && s.titleSlug && s.submittedAtMs > connectedAtMs)
          .sort((a, b) => a.submittedAtMs - b.submittedAtMs);

        // Pre-filter already synced externalIds in one query
        const extIds = candidates.map((c) => `lc:${c.id}`);
        const existingSynced = extIds.length
          ? await Attempt.find({ userId, externalId: { $in: extIds } })
              .select('externalId')
              .lean()
          : [];
        const seenExtIds = new Set(existingSynced.map((a) => a.externalId));

        // Pre-fetch missing problem metadata in small concurrent batches
        const uncachedSlugs = [];
        const slugSeen = new Set();
        for (const sub of candidates) {
          if (seenExtIds.has(`lc:${sub.id}`)) continue;
          const canonicalLink = `https://leetcode.com/problems/${encodeURIComponent(sub.titleSlug)}/`;
          if (
            !problemLookup.byLink.has(normalizeTextKey(canonicalLink)) &&
            !problemLookup.byTitle.has(normalizeTextKey(sub.title)) &&
            !slugSeen.has(sub.titleSlug)
          ) {
            slugSeen.add(sub.titleSlug);
            uncachedSlugs.push(sub.titleSlug);
          }
        }

        const fetchedMetaMap = new Map();
        for (let i = 0; i < uncachedSlugs.length; i += META_BATCH_SIZE) {
          const batch = uncachedSlugs.slice(i, i + META_BATCH_SIZE);
          const settled = await Promise.allSettled(batch.map((slug) => fetchLeetCodeMeta(slug)));
          settled.forEach((res, idx) => {
            if (res.status === 'fulfilled' && res.value) {
              fetchedMetaMap.set(batch[idx], res.value);
            }
          });
        }

        for (const sub of candidates) {
          const externalId = `lc:${sub.id}`;
          if (seenExtIds.has(externalId)) continue;

          const canonicalLink = `https://leetcode.com/problems/${encodeURIComponent(sub.titleSlug)}/`;
          const meta = fetchedMetaMap.get(sub.titleSlug) || {
            platform: 'leetcode',
            title: sub.title || sub.titleSlug,
            difficulty: 'medium',
            topics: ['Algorithms'],
            link: canonicalLink,
          };

          const { problem, created } = await resolveOrCreateProblem({
            userId,
            problemLookup,
            meta,
          });
          const inserted = await createAttemptIfAbsent({
            userId,
            problemId: problem._id,
            attemptedAt: new Date(sub.submittedAtMs),
            externalId,
            notes: 'Auto-synced from LeetCode',
          });

          if (inserted) {
            seenExtIds.add(externalId);
            summary.syncedAttemptsCount += 1;
            summary.platforms.leetcode.added += 1;
            if (created) {
              summary.syncedProblemsCount += 1;
              summary.createdProblems.push({
                id: problem._id.toString(),
                title: problem.title,
                platform: problem.platform,
              });
            }
          }
        }

        await User.updateOne(
          { _id: userId, leetcodeHandle: user.leetcodeHandle },
          {
            $set: {
              'profileSync.leetcode.lastSyncedAt': now,
              'profileSync.leetcode.lastError': '',
            },
          }
        );
        summary.platforms.leetcode = {
          status: 'synced',
          added: summary.platforms.leetcode.added,
          connectedAt: lcSync.connectedAt,
          lastSyncedAt: now,
        };
      } catch (err) {
        const errMsg = String(err.message || 'Sync error').slice(0, 280);
        await User.updateOne(
          { _id: userId, leetcodeHandle: user.leetcodeHandle },
          { $set: { 'profileSync.leetcode.lastError': errMsg } }
        );
        summary.platforms.leetcode = {
          status: 'error',
          added: 0,
          connectedAt: lcSync.connectedAt,
          lastSyncedAt: lcSync.lastSyncedAt || null,
          error: errMsg,
        };
      }
    }
  }

  // 2. Sync Codeforces
  if (cfHandle) {
    const cfSync = user.profileSync.codeforces || {};
    if (!cfSync.connectedAt) {
      const cfState = { connectedAt: now, lastSyncedAt: now, lastError: '' };
      await User.updateOne(
        { _id: userId, codeforcesHandle: user.codeforcesHandle },
        { $set: { 'profileSync.codeforces': cfState } }
      );
      summary.platforms.codeforces = {
        status: 'initialized',
        added: 0,
        connectedAt: now,
        lastSyncedAt: now,
      };
    } else if (
      !force &&
      cfSync.lastSyncedAt &&
      now.getTime() - new Date(cfSync.lastSyncedAt).getTime() < SYNC_COOLDOWN_MS
    ) {
      summary.platforms.codeforces = {
        status: 'cooldown',
        added: 0,
        connectedAt: cfSync.connectedAt,
        lastSyncedAt: cfSync.lastSyncedAt,
      };
    } else {
      const connectedAtMs = new Date(cfSync.connectedAt).getTime();
      try {
        const recentSubs = await fetchCodeforcesList(cfHandle);
        const candidates = recentSubs
          .filter(
            (sub) =>
              sub &&
              sub.verdict === 'OK' &&
              sub.problem?.name &&
              Number(sub.creationTimeSeconds) * 1000 > connectedAtMs
          )
          .map((sub) => ({
            id: String(sub.id),
            submittedAtMs: Number(sub.creationTimeSeconds) * 1000,
            problem: sub.problem,
          }))
          .sort((a, b) => a.submittedAtMs - b.submittedAtMs);

        const extIds = candidates.map((c) => `cf:${c.id}`);
        const existingSynced = extIds.length
          ? await Attempt.find({ userId, externalId: { $in: extIds } })
              .select('externalId')
              .lean()
          : [];
        const seenExtIds = new Set(existingSynced.map((a) => a.externalId));

        for (const sub of candidates) {
          const externalId = `cf:${sub.id}`;
          if (seenExtIds.has(externalId)) continue;

          const cfProb = sub.problem;
          const topics =
            Array.isArray(cfProb.tags) && cfProb.tags.length > 0
              ? cfProb.tags.map((t) => String(t).charAt(0).toUpperCase() + String(t).slice(1))
              : ['Competitive Programming'];

          const titlePrefix = cfProb.index ? `${cfProb.index}. ` : '';
          const meta = {
            platform: 'other',
            title: `${titlePrefix}${cfProb.name}`.trim(),
            difficulty: mapCodeforcesDifficulty(cfProb.rating),
            topics,
            link: buildCodeforcesLink(cfProb),
          };

          const { problem, created } = await resolveOrCreateProblem({
            userId,
            problemLookup,
            meta,
          });
          const inserted = await createAttemptIfAbsent({
            userId,
            problemId: problem._id,
            attemptedAt: new Date(sub.submittedAtMs),
            externalId,
            notes: 'Auto-synced from Codeforces',
          });

          if (inserted) {
            seenExtIds.add(externalId);
            summary.syncedAttemptsCount += 1;
            summary.platforms.codeforces.added += 1;
            if (created) {
              summary.syncedProblemsCount += 1;
              summary.createdProblems.push({
                id: problem._id.toString(),
                title: problem.title,
                platform: problem.platform,
              });
            }
          }
        }

        await User.updateOne(
          { _id: userId, codeforcesHandle: user.codeforcesHandle },
          {
            $set: {
              'profileSync.codeforces.lastSyncedAt': now,
              'profileSync.codeforces.lastError': '',
            },
          }
        );
        summary.platforms.codeforces = {
          status: 'synced',
          added: summary.platforms.codeforces.added,
          connectedAt: cfSync.connectedAt,
          lastSyncedAt: now,
        };
      } catch (err) {
        const errMsg = String(err.message || 'Sync error').slice(0, 280);
        await User.updateOne(
          { _id: userId, codeforcesHandle: user.codeforcesHandle },
          { $set: { 'profileSync.codeforces.lastError': errMsg } }
        );
        summary.platforms.codeforces = {
          status: 'error',
          added: 0,
          connectedAt: cfSync.connectedAt,
          lastSyncedAt: cfSync.lastSyncedAt || null,
          error: errMsg,
        };
      }
    }
  }

  return summary;
}

module.exports = {
  HANDLE_REGEX,
  isValidHandleFormat,
  verifyExternalHandle,
  syncUserProfiles,
  fetchLeetCodeRecentAccepted,
  fetchCodeforcesSubmissions,
};
