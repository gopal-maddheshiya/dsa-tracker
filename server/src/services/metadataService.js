/**
 * Problem Metadata Extraction Service
 * Fetches real problem details (title, difficulty, topics, platform) from external URLs
 * with strict SSRF validation, manual redirect verification, and response size bounds.
 */

const dns = require('dns').promises;
const net = require('net');

const DEFAULT_TIMEOUT_MS = 7000;
const MAX_RESPONSE_BYTES = 2 * 1024 * 1024; // 2 MB cap
const MAX_CODEFORCES_BYTES = 10 * 1024 * 1024; // 10 MB cap for full problemset index
const MAX_REDIRECTS = 3;
const CODEFORCES_CACHE_TTL_MS = 15 * 60 * 1000;

let codeforcesCache = {
  fetchedAt: 0,
  problems: null,
};

function expandIpv6ToWords(ip) {
  let clean = ip.toLowerCase();
  // Convert trailing embedded IPv4 (e.g., ::ffff:127.0.0.1) into 2 hex words
  const lastColon = clean.lastIndexOf(':');
  if (lastColon !== -1 && clean.slice(lastColon + 1).includes('.')) {
    const ipv4Part = clean.slice(lastColon + 1);
    if (net.isIP(ipv4Part) !== 4) return null;
    const octets = ipv4Part.split('.').map(Number);
    const hi = ((octets[0] << 8) | octets[1]).toString(16);
    const lo = ((octets[2] << 8) | octets[3]).toString(16);
    clean = `${clean.slice(0, lastColon)}:${hi}:${lo}`;
  }

  const sides = clean.split('::');
  if (sides.length > 2) return null;

  const parseGroups = (part) => (part === '' ? [] : part.split(':').map((g) => parseInt(g, 16)));
  if (sides.length === 2) {
    const left = parseGroups(sides[0]);
    const right = parseGroups(sides[1]);
    const missing = 8 - (left.length + right.length);
    if (missing < 1) return null;
    return [...left, ...Array(missing).fill(0), ...right];
  }

  const full = parseGroups(clean);
  return full.length === 8 ? full : null;
}

function isPrivateOrBlockedIp(ip) {
  if (!ip || typeof ip !== 'string') return true;
  // Strip IPv6 brackets and zone index (e.g. "[fe80::1%eth0]")
  const normalized = ip.trim().replace(/^\[|\]$/g, '').split('%')[0].toLowerCase();
  if (!normalized) return true;

  const version = net.isIP(normalized);
  if (version === 4) {
    const parts = normalized.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return true;
    const [a, b] = parts;
    if (a === 0) return true; // 0.0.0.0/8
    if (a === 10) return true; // RFC1918
    if (a === 127) return true; // Loopback
    if (a === 169 && b === 254) return true; // Link-local / cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // RFC1918
    if (a === 192 && b === 168) return true; // RFC1918
    if (a === 100 && b >= 64 && b <= 127) return true; // Carrier-grade NAT
    if (a >= 224) return true; // Multicast / reserved
    return false;
  }

  if (version === 6) {
    const words = expandIpv6ToWords(normalized);
    if (!words) return true;

    const allZeroPrefix = words.slice(0, 5).every((w) => w === 0);
    // Unspecified :: (0:0:0:0:0:0:0:0) or Loopback ::1 (0:0:0:0:0:0:0:1)
    if (allZeroPrefix && words[5] === 0 && words[6] === 0 && (words[7] === 0 || words[7] === 1)) {
      return true;
    }
    // IPv4-mapped ::ffff:0:0/96 or IPv4-compatible ::0:0/96
    if (allZeroPrefix && (words[5] === 0xffff || words[5] === 0)) {
      const embeddedIpv4 = [
        (words[6] >> 8) & 0xff,
        words[6] & 0xff,
        (words[7] >> 8) & 0xff,
        words[7] & 0xff,
      ].join('.');
      return isPrivateOrBlockedIp(embeddedIpv4);
    }

    const first = words[0];
    // Unique local fc00::/7
    if ((first & 0xfe00) === 0xfc00) return true;
    // Link-local fe80::/10
    if ((first & 0xffc0) === 0xfe80) return true;
    // Deprecated site-local fec0::/10
    if ((first & 0xffc0) === 0xfec0) return true;
    // Multicast ff00::/8
    if ((first & 0xff00) === 0xff00) return true;
    // NAT64 well-known prefix 64:ff9b::/96 (check embedded IPv4)
    if (first === 0x0064 && words[1] === 0xff9b && words[2] === 0 && words[3] === 0) {
      const embeddedNat64 = [
        (words[6] >> 8) & 0xff,
        words[6] & 0xff,
        (words[7] >> 8) & 0xff,
        words[7] & 0xff,
      ].join('.');
      return isPrivateOrBlockedIp(embeddedNat64);
    }

    return false;
  }

  return true;
}

async function assertSafeExternalUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Invalid URL format.');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only HTTP and HTTPS problem URLs are permitted.');
  }

  if (parsed.port && parsed.port !== '80' && parsed.port !== '443') {
    throw new Error('Non-standard network ports are not permitted.');
  }

  if (parsed.username || parsed.password) {
    throw new Error('URLs with embedded credentials are not allowed.');
  }

  // Strip square brackets from IPv6 literals before net.isIP / DNS validation
  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    !hostname ||
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal')
  ) {
    throw new Error('Private or local network URLs are not permitted.');
  }

  if (net.isIP(hostname) !== 0) {
    if (isPrivateOrBlockedIp(hostname)) {
      throw new Error('Private or internal IP addresses are not permitted.');
    }
    return parsed;
  }

  const records = await dns.lookup(hostname, { all: true }).catch(() => []);
  if (!records || records.length === 0) {
    throw new Error('Unable to resolve target problem hostname.');
  }
  if (records.some((rec) => isPrivateOrBlockedIp(rec.address))) {
    throw new Error('Resolved host points to a blocked internal network address.');
  }

  return parsed;
}

async function readBoundedText(response, maxBytes = MAX_RESPONSE_BYTES) {
  if (!response.body) {
    return await response.text();
  }
  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new Error('Remote response exceeded maximum allowed size.');
      }
      chunks.push(value);
    }
  }

  return Buffer.concat(chunks.map((c) => Buffer.from(c))).toString('utf8');
}

async function readBoundedJson(response, maxBytes = MAX_RESPONSE_BYTES) {
  const raw = await readBoundedText(response, maxBytes);
  return JSON.parse(raw);
}

/**
 * Normalizes difficulty string to match schema enum ('easy' | 'medium' | 'hard')
 * @param {string} raw
 * @returns {'easy' | 'medium' | 'hard'}
 */
function normalizeDifficulty(raw) {
  if (!raw || typeof raw !== 'string') return 'medium';
  const lower = raw.trim().toLowerCase();
  if (['easy', 'basic', 'school', 'simple'].includes(lower)) return 'easy';
  if (['hard', 'expert'].includes(lower)) return 'hard';
  return 'medium';
}

/**
 * Fetch with timeout, SSRF hop verification, and manual redirect following
 */
async function fetchWithTimeout(url, options = {}, timeoutMs = DEFAULT_TIMEOUT_MS) {
  let currentUrl = url;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    await assertSafeExternalUrl(currentUrl);

    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(currentUrl, {
        ...options,
        redirect: 'manual',
        signal: controller.signal,
      });

      if (
        response.status >= 300 &&
        response.status < 400 &&
        response.headers.get('location')
      ) {
        if (hop === MAX_REDIRECTS) {
          throw new Error('Too many redirects while fetching problem URL.');
        }
        currentUrl = new URL(response.headers.get('location'), currentUrl).toString();
        continue;
      }

      return response;
    } finally {
      clearTimeout(id);
    }
  }

  throw new Error('Failed to fetch problem URL safely.');
}

/**
 * 1. LeetCode Extractor using public GraphQL API
 */
async function fetchLeetCodeBySlug(rawSlug) {
  const titleSlug = String(rawSlug || '').toLowerCase().trim();
  if (!titleSlug) {
    throw new Error('Invalid LeetCode problem slug.');
  }

  const graphqlQuery = {
    query: `
      query getQuestionDetail($titleSlug: String!) {
        question(titleSlug: $titleSlug) {
          questionFrontendId
          title
          difficulty
          topicTags {
            name
          }
        }
      }
    `,
    variables: { titleSlug },
  };

  const response = await fetchWithTimeout(
    'https://leetcode.com/graphql',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        Referer: 'https://leetcode.com',
      },
      body: JSON.stringify(graphqlQuery),
    },
    DEFAULT_TIMEOUT_MS
  );

  if (!response.ok) {
    throw new Error(`LeetCode API returned status ${response.status}`);
  }

  const data = await readBoundedJson(response);
  const question = data?.data?.question;
  if (!question || !question.title) {
    throw new Error('LeetCode problem not found or slug is invalid.');
  }

  const topics = Array.isArray(question.topicTags) && question.topicTags.length > 0
    ? question.topicTags.map((t) => t.name).filter(Boolean)
    : ['Algorithms'];

  return {
    platform: 'leetcode',
    title: question.title.trim(),
    difficulty: normalizeDifficulty(question.difficulty),
    topics: topics.length > 0 ? topics : ['Algorithms'],
    link: `https://leetcode.com/problems/${encodeURIComponent(titleSlug)}/`,
  };
}

async function fetchLeetCode(url) {
  const match = url.match(/leetcode\.com\/problems\/([^/?#]+)/i);
  if (!match || !match[1]) {
    throw new Error('Invalid LeetCode problem URL structure.');
  }

  return fetchLeetCodeBySlug(match[1]);
}

/**
 * 2. GeeksforGeeks Extractor using __NEXT_DATA__
 */
async function fetchGFG(url) {
  const response = await fetchWithTimeout(
    url,
    {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
    },
    DEFAULT_TIMEOUT_MS
  );

  if (!response.ok) {
    throw new Error(`GeeksforGeeks returned status ${response.status}`);
  }

  const html = await readBoundedText(response);
  const nextDataMatch = html.match(
    /<script id="__NEXT_DATA__" type="application\/json">([^<]+)<\/script>/
  );

  let title = '';
  let difficulty = 'medium';
  let topics = [];

  if (nextDataMatch) {
    try {
      const nextData = JSON.parse(nextDataMatch[1]);
      const probData = nextData?.props?.pageProps?.initialState?.problemData?.allData?.probData;
      if (probData) {
        title = probData.problem_name || probData.title || '';
        difficulty = probData.difficulty || probData.problem_level_text || 'medium';
        const rawTags = probData.tags?.topic_tags || probData.topic_tags || [];
        if (Array.isArray(rawTags)) {
          topics = rawTags
            .map((t) => (typeof t === 'string' ? t : t?.name || t?.tag_name))
            .filter(Boolean);
        }
      }
    } catch (_) {
      // Fall through to HTML meta tags
    }
  }

  // Fallback to og:title or title tag if nextData extraction didn't yield title
  if (!title) {
    const ogTitleMatch = html.match(
      /<meta\s+property=["']og:title["']\s+content=["']([^"']+)["']/i
    );
    if (ogTitleMatch) {
      title = ogTitleMatch[1].split('|')[0].trim();
    } else {
      const titleTagMatch = html.match(/<title>([^<]+)<\/title>/i);
      if (titleTagMatch) {
        title = titleTagMatch[1].split('|')[0].trim();
      }
    }
  }

  if (!title) {
    throw new Error('Unable to extract GeeksforGeeks problem title.');
  }

  if (topics.length === 0) {
    topics = ['Data Structures'];
  }

  return {
    platform: 'gfg',
    title: title.trim(),
    difficulty: normalizeDifficulty(difficulty),
    topics,
    link: url.trim(),
  };
}

/**
 * 3. HackerRank Extractor using REST challenges API
 */
async function fetchHackerRank(url) {
  const match = url.match(/hackerrank\.com\/challenges\/([^/?#]+)/i);
  if (!match || !match[1]) {
    throw new Error('Invalid HackerRank challenge URL structure.');
  }

  const slug = match[1].toLowerCase().trim();
  const response = await fetchWithTimeout(
    `https://www.hackerrank.com/rest/contests/master/challenges/${encodeURIComponent(slug)}`,
    {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko)',
        Accept: 'application/json',
      },
    },
    DEFAULT_TIMEOUT_MS
  );

  if (!response.ok) {
    throw new Error(`HackerRank API returned status ${response.status}`);
  }

  const json = await readBoundedJson(response);
  const model = json?.model;
  if (!model || !model.name) {
    throw new Error('HackerRank challenge not found.');
  }

  const topics = [];
  if (model.track?.name) topics.push(model.track.name);
  if (model.primary_contest?.name) topics.push(model.primary_contest.name);

  return {
    platform: 'hackerrank',
    title: model.name.trim(),
    difficulty: normalizeDifficulty(model.difficulty_name),
    topics: topics.length > 0 ? topics : ['Algorithms'],
    link: `https://www.hackerrank.com/challenges/${slug}/problem`,
  };
}

/**
 * 4. Codeforces Extractor
 * Maps to platform: 'other' to satisfy Problem model enum constraints
 */
async function fetchCodeforces(url) {
  const match = url.match(/codeforces\.com\/(?:problemset\/problem|contest)\/(\d+)\/([A-Z0-9]+)/i);
  if (!match) {
    throw new Error('Invalid Codeforces problem URL structure.');
  }

  const contestId = parseInt(match[1], 10);
  const index = match[2].toUpperCase();

  let problems = null;
  if (
    codeforcesCache.problems &&
    Date.now() - codeforcesCache.fetchedAt < CODEFORCES_CACHE_TTL_MS
  ) {
    problems = codeforcesCache.problems;
  } else {
    const response = await fetchWithTimeout(
      'https://codeforces.com/api/problemset.problems',
      {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        },
      },
      DEFAULT_TIMEOUT_MS
    );

    if (!response.ok) {
      throw new Error(`Codeforces API returned status ${response.status}`);
    }

    const json = await readBoundedJson(response, MAX_CODEFORCES_BYTES);
    if (json.status !== 'OK' || !Array.isArray(json.result?.problems)) {
      throw new Error('Failed to query Codeforces problemset.');
    }

    problems = json.result.problems;
    codeforcesCache = {
      fetchedAt: Date.now(),
      problems,
    };
  }

  const problem = problems.find(
    (p) => p.contestId === contestId && p.index === index
  );

  if (!problem) {
    throw new Error(`Codeforces problem ${contestId}${index} not found.`);
  }

  let difficulty = 'medium';
  if (problem.rating) {
    if (problem.rating < 1200) difficulty = 'easy';
    else if (problem.rating > 1800) difficulty = 'hard';
    else difficulty = 'medium';
  }

  const topics = Array.isArray(problem.tags) && problem.tags.length > 0
    ? problem.tags.map((t) => t.charAt(0).toUpperCase() + t.slice(1))
    : ['Competitive Programming'];

  return {
    platform: 'other',
    title: `${problem.index}. ${problem.name}`.trim(),
    difficulty,
    topics,
    link: `https://codeforces.com/problemset/problem/${contestId}/${index}`,
  };
}

/**
 * 5. Generic Web Page Metadata Extractor
 */
async function fetchGeneric(url) {
  const response = await fetchWithTimeout(
    url,
    {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko)',
        Accept: 'text/html',
      },
    },
    DEFAULT_TIMEOUT_MS
  );

  if (!response.ok) {
    throw new Error(`Page returned status ${response.status}`);
  }

  const html = await readBoundedText(response);
  let title = '';
  const ogTitleMatch = html.match(
    /<meta\s+property=["']og:title["']\s+content=["']([^"']+)["']/i
  );
  if (ogTitleMatch) {
    title = ogTitleMatch[1];
  } else {
    const titleTagMatch = html.match(/<title>([^<]+)<\/title>/i);
    if (titleTagMatch) {
      title = titleTagMatch[1];
    }
  }

  if (!title) {
    throw new Error('Could not find problem title on this page.');
  }

  return {
    platform: 'other',
    title: title.split(/[-–|]/)[0].trim(),
    difficulty: 'medium',
    topics: ['General'],
    link: url.trim(),
  };
}

/**
 * Main dispatcher to extract problem metadata from an external URL
 * @param {string} url
 * @returns {Promise<{ platform: string, title: string, difficulty: string, topics: string[], link: string }>}
 */
async function extractProblemMetadata(url) {
  const trimmed = url.trim();
  const parsed = await assertSafeExternalUrl(trimmed);
  const host = parsed.hostname.toLowerCase();
  const pathname = parsed.pathname.toLowerCase();

  if (
    (host === 'leetcode.com' || host.endsWith('.leetcode.com')) &&
    pathname.startsWith('/problems/')
  ) {
    return await fetchLeetCode(trimmed);
  }

  if (
    (host === 'geeksforgeeks.org' || host.endsWith('.geeksforgeeks.org')) &&
    pathname.startsWith('/problems/')
  ) {
    return await fetchGFG(trimmed);
  }

  if (
    (host === 'hackerrank.com' || host.endsWith('.hackerrank.com')) &&
    pathname.startsWith('/challenges/')
  ) {
    return await fetchHackerRank(trimmed);
  }

  if (host === 'codeforces.com' || host.endsWith('.codeforces.com')) {
    return await fetchCodeforces(trimmed);
  }

  return await fetchGeneric(trimmed);
}

module.exports = {
  extractProblemMetadata,
  fetchLeetCodeBySlug,
  readBoundedJson,
  normalizeDifficulty,
  assertSafeExternalUrl,
  isPrivateOrBlockedIp,
};

