/**
 * Problem Metadata Extraction Service
 * Fetches real problem details (title, difficulty, topics, platform) from external URLs.
 */

const DEFAULT_TIMEOUT_MS = 7000;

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
 * Fetch with timeout using AbortController
 */
async function fetchWithTimeout(url, options = {}, timeoutMs = DEFAULT_TIMEOUT_MS) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    return response;
  } finally {
    clearTimeout(id);
  }
}

/**
 * 1. LeetCode Extractor using public GraphQL API
 */
async function fetchLeetCode(url) {
  const match = url.match(/leetcode\.com\/problems\/([^/?#]+)/i);
  if (!match || !match[1]) {
    throw new Error('Invalid LeetCode problem URL structure.');
  }

  const titleSlug = match[1].toLowerCase().trim();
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

  const data = await response.json();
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
    link: `https://leetcode.com/problems/${titleSlug}/`,
  };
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

  const html = await response.text();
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
    `https://www.hackerrank.com/rest/contests/master/challenges/${slug}`,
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

  const json = await response.json();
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

  const json = await response.json();
  if (json.status !== 'OK' || !Array.isArray(json.result?.problems)) {
    throw new Error('Failed to query Codeforces problemset.');
  }

  const problem = json.result.problems.find(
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

  const html = await response.text();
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

  if (/leetcode\.com\/problems\//i.test(trimmed)) {
    return await fetchLeetCode(trimmed);
  }

  if (/geeksforgeeks\.org\/problems\//i.test(trimmed)) {
    return await fetchGFG(trimmed);
  }

  if (/hackerrank\.com\/challenges\//i.test(trimmed)) {
    return await fetchHackerRank(trimmed);
  }

  if (/codeforces\.com\//i.test(trimmed)) {
    return await fetchCodeforces(trimmed);
  }

  return await fetchGeneric(trimmed);
}

module.exports = {
  extractProblemMetadata,
  normalizeDifficulty,
};

