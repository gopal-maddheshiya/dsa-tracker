const crypto = require('crypto');

const CACHE_TTL_MS = 15 * 60 * 1000;
const MAX_CACHE_ENTRIES = 200;
const GEMINI_TIMEOUT_MS = 12000;

const insightsCache = new Map();

function sanitizeRoute(rawRoute, fallbackTopic = null) {
  if (typeof rawRoute === 'string') {
    const trimmed = rawRoute.trim();
    if (
      trimmed === '/revision' ||
      trimmed === '/problems' ||
      trimmed.startsWith('/problems?') ||
      trimmed === '/settings'
    ) {
      return trimmed;
    }
  }
  if (fallbackTopic) {
    return `/problems?topic=${encodeURIComponent(fallbackTopic)}`;
  }
  return '/problems';
}

function buildMetricsDigest(summaryPayload) {
  return crypto
    .createHash('sha256')
    .update(JSON.stringify(summaryPayload))
    .digest('hex')
    .slice(0, 16);
}

/**
 * Generates deterministic rule-based coaching insights whenever Gemini is unavailable
 * or during automated unit tests.
 */
function buildDeterministicInsights(context) {
  const {
    totalTracked = 0,
    totalAttemptedProblems = 0,
    firstTryAccuracyPct = 0,
    avgSolveTimeMinutes = 0,
    difficultyBreakdown = {},
    approachBreakdown = {},
    weakTopics = [],
    strongTopics = [],
    overdueCount = 0,
    currentStreak = 0,
    targetRole = 'Software Engineer',
  } = context;

  if (totalTracked === 0 || totalAttemptedProblems === 0) {
    return {
      source: 'deterministic',
      model: null,
      generatedAt: new Date().toISOString(),
      readinessTier: 'Getting Started',
      verdict:
        totalTracked === 0
          ? `Add your first 3-5 practice problems tailored toward ${targetRole} to unlock readiness diagnostics.`
          : `You have ${totalTracked} tracked problems ready—log your first timed practice attempt to begin measuring speed and accuracy.`,
      bottlenecks: [
        'No timed practice attempts recorded in this window yet.',
        'Topic struggle hotspots will unlock after 3+ logged attempts.',
      ],
      studyPlan: [
        {
          title: 'Log a timed Easy warmup',
          detail: 'Record solve duration and solution approach to calibrate your baseline speed.',
          topic: null,
          route: '/problems?difficulty=easy',
        },
        {
          title: 'Build your Medium core queue',
          detail: 'Start mixing array, hash map, or two-pointer problems to establish consistency.',
          topic: null,
          route: '/problems?difficulty=medium',
        },
      ],
      approachTip:
        'Always tag whether your solution was Brute Force, Better, or Optimal so you can track interview-grade code quality over time.',
    };
  }

  let readinessTier = 'Foundations Focus';
  if (firstTryAccuracyPct >= 65 && avgSolveTimeMinutes > 0 && avgSolveTimeMinutes <= 30 && totalAttemptedProblems >= 15) {
    readinessTier = 'Interview Ready';
  } else if (firstTryAccuracyPct >= 40 || totalAttemptedProblems >= 10) {
    readinessTier = 'Building Momentum';
  }

  const topWeak = weakTopics[0] || null;
  const secondWeak = weakTopics[1] || null;
  const topStrong = strongTopics[0] || null;

  const medStats = difficultyBreakdown.Medium || { avgMinutes: 0, targetMinutes: 30 };
  const bruteCount = approachBreakdown.brute_force || 0;
  const optimalCount = approachBreakdown.optimal || 0;
  const totalCoded = approachBreakdown.totalCoded || 0;
  const optimalPct = totalCoded > 0 ? Math.round((optimalCount / totalCoded) * 100) : null;

  const bottlenecks = [];
  if (topWeak) {
    bottlenecks.push(
      `${topWeak.topic} has a ${topWeak.successRate}% solve rate across ${topWeak.totalAttempts} attempts (${topWeak.avgTimeMinutes || 0}m avg).`
    );
  }
  if (overdueCount > 0) {
    bottlenecks.push(
      `${overdueCount} spaced-repetition problem${overdueCount === 1 ? '' : 's'} are past due in your Leitner review queue.`
    );
  }
  if (medStats.avgMinutes > medStats.targetMinutes) {
    bottlenecks.push(
      `Medium problems average ${medStats.avgMinutes}m vs the ${medStats.targetMinutes}m interview benchmark.`
    );
  } else if (optimalPct !== null && optimalPct < 50 && bruteCount > 0) {
    bottlenecks.push(
      `Only ${optimalPct}% of coded attempts reached Optimal complexity (${bruteCount} remained Brute Force).`
    );
  }
  if (bottlenecks.length === 0) {
    bottlenecks.push(
      `First-try pass rate is ${firstTryAccuracyPct}%—tighten edge-case dry runs before coding to push past 70%.`
    );
  }

  const studyPlan = [];
  if (overdueCount > 0) {
    studyPlan.push({
      title: `Clear top ${Math.min(overdueCount, 5)} overdue reviews`,
      detail: 'Revisit decayed problems first to lock in long-term recall before adding new ones.',
      topic: null,
      route: '/revision',
    });
  }
  if (topWeak) {
    studyPlan.push({
      title: `Drill ${topWeak.topic} weak spots`,
      detail: `Re-attempt ${Math.max(1, topWeak.problemCount - topWeak.solvedCount)} unsolved ${topWeak.topic} problem(s) aiming for <=25m clean solves.`,
      topic: topWeak.topic,
      route: `/problems?topic=${encodeURIComponent(topWeak.topic)}`,
    });
  }
  if (secondWeak && studyPlan.length < 3) {
    studyPlan.push({
      title: `Stabilize ${secondWeak.topic} patterns`,
      detail: `Practice 2 targeted ${secondWeak.topic} problems without hints to move past ${secondWeak.successRate}% solve rate.`,
      topic: secondWeak.topic,
      route: `/problems?topic=${encodeURIComponent(secondWeak.topic)}`,
    });
  }
  if (studyPlan.length < 3) {
    studyPlan.push({
      title: 'Push timed Medium sets',
      detail: 'Run back-to-back 30-minute Medium sessions to build interview stamina.',
      topic: null,
      route: '/problems?difficulty=medium',
    });
  }

  const verdictParts = [
    `Across ${totalAttemptedProblems} attempted problems for ${targetRole}, your first-try pass rate is ${firstTryAccuracyPct}% at ${avgSolveTimeMinutes || 0}m average speed.`,
  ];
  if (topStrong && topWeak) {
    verdictParts.push(
      `${topStrong.topic} is a clear strength (${topStrong.successRate}%), while ${topWeak.topic} needs targeted reinforcement.`
    );
  } else if (currentStreak > 0) {
    verdictParts.push(`You are carrying a ${currentStreak}-day practice streak.`);
  }

  const approachTip =
    totalCoded > 0
      ? `You solved ${optimalPct}% of coded attempts with an Optimal approach (${optimalCount}/${totalCoded}). Push to optimize Better/Brute Force solutions on your next revision pass.`
      : 'Start saving your Java code and approach tier (Optimal vs Brute Force) in Practice Logs to unlock solution-quality coaching.';

  return {
    source: 'deterministic',
    model: null,
    generatedAt: new Date().toISOString(),
    readinessTier,
    verdict: verdictParts.join(' '),
    bottlenecks: bottlenecks.slice(0, 3),
    studyPlan: studyPlan.slice(0, 3),
    approachTip,
  };
}

function normalizeAiPayload(raw, allowedTopicsSet, modelName, fallback) {
  if (!raw || typeof raw !== 'object') return fallback;

  const validTiers = new Set([
    'Interview Ready',
    'Building Momentum',
    'Foundations Focus',
    'Getting Started',
  ]);

  const readinessTier = validTiers.has(raw.readinessTier)
    ? raw.readinessTier
    : fallback.readinessTier;

  const verdict =
    typeof raw.verdict === 'string' && raw.verdict.trim().length > 12
      ? raw.verdict.trim().slice(0, 360)
      : fallback.verdict;

  const bottlenecks = Array.isArray(raw.bottlenecks)
    ? raw.bottlenecks
        .map((b) => (typeof b === 'string' ? b.trim() : ''))
        .filter((b) => b.length > 5)
        .slice(0, 3)
    : [];

  const studyPlan = Array.isArray(raw.studyPlan)
    ? raw.studyPlan
        .map((step) => {
          if (!step || typeof step !== 'object') return null;
          const title = typeof step.title === 'string' ? step.title.trim().slice(0, 90) : '';
          const detail = typeof step.detail === 'string' ? step.detail.trim().slice(0, 220) : '';
          if (!title || !detail) return null;
          const topic =
            typeof step.topic === 'string' && allowedTopicsSet.has(step.topic.trim())
              ? step.topic.trim()
              : null;
          return {
            title,
            detail,
            topic,
            route: sanitizeRoute(step.route, topic),
          };
        })
        .filter(Boolean)
        .slice(0, 3)
    : [];

  const approachTip =
    typeof raw.approachTip === 'string' && raw.approachTip.trim().length > 10
      ? raw.approachTip.trim().slice(0, 280)
      : fallback.approachTip;

  return {
    source: 'gemini',
    model: modelName,
    generatedAt: new Date().toISOString(),
    readinessTier,
    verdict,
    bottlenecks: bottlenecks.length > 0 ? bottlenecks : fallback.bottlenecks,
    studyPlan: studyPlan.length > 0 ? studyPlan : fallback.studyPlan,
    approachTip,
  };
}

/**
 * Generates personalized DSA study coaching via Gemini AI with caching and deterministic fallback.
 */
async function generateAnalyticsAiInsights({
  userId,
  scope = 'all',
  refresh = false,
  context,
}) {
  const digest = buildMetricsDigest(context);
  const cacheKey = `${userId}:${scope}:${digest}`;

  if (!refresh && insightsCache.has(cacheKey)) {
    const cached = insightsCache.get(cacheKey);
    if (Date.now() - cached.createdAt < CACHE_TTL_MS) {
      return { ...cached.payload, cached: true };
    }
    insightsCache.delete(cacheKey);
  }

  const fallback = buildDeterministicInsights(context);
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  const modelName = (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim();

  // Keep automated test runs fast and offline-safe
  if (
    process.env.NODE_ENV === 'test' ||
    !apiKey ||
    context.totalTracked === 0 ||
    context.totalAttemptedProblems === 0
  ) {
    return fallback;
  }

  let timeoutId = null;
  try {
    const { GoogleGenAI } = require('@google/genai');
    const ai = new GoogleGenAI({ apiKey });
    const controller = new AbortController();
    timeoutId = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

    const promptPayload = {
      scope,
      targetRole: context.targetRole,
      preferredLanguage: context.preferredLanguage,
      totalTrackedProblems: context.totalTracked,
      totalAttemptedProblems: context.totalAttemptedProblems,
      firstTryAccuracyPct: context.firstTryAccuracyPct,
      avgSolveTimeMinutes: context.avgSolveTimeMinutes,
      retentionRatePct: context.retentionRatePct,
      overdueReviews: context.overdueCount,
      currentStreakDays: context.currentStreak,
      difficultyStats: context.difficultyBreakdown,
      approachBreakdown: context.approachBreakdown,
      weakTopics: context.weakTopics,
      strongTopics: context.strongTopics,
    };

    const allowedTopics = [
      ...(context.weakTopics || []).map((t) => t.topic),
      ...(context.strongTopics || []).map((t) => t.topic),
    ];

    const prompt = [
      'You are an expert technical interview DSA coach.',
      'Analyze the user telemetry JSON below and return ONLY valid JSON with this exact schema:',
      '{',
      '  "readinessTier": "Interview Ready" | "Building Momentum" | "Foundations Focus" | "Getting Started",',
      '  "verdict": "Concise 1-2 sentence diagnosis citing concrete numbers.",',
      '  "bottlenecks": ["Up to 3 specific bottlenecks grounded in numbers."],',
      '  "studyPlan": [{ "title": "Short action title", "detail": "Concrete instruction", "topic": "Exact topic from telemetry or null", "route": "/revision or /problems?topic=... or /problems?difficulty=..." }],',
      '  "approachTip": "1 concise sentence on Optimal vs Brute Force quality and solve speed."',
      '}',
      `Allowed topic names: ${JSON.stringify(allowedTopics)}. Do not invent topics outside this list.`,
      `User telemetry: ${JSON.stringify(promptPayload)}`,
    ].join('\n');

    const response = await ai.models.generateContent({
      model: modelName,
      contents: prompt,
      config: {
        temperature: 0.3,
        responseMimeType: 'application/json',
        abortSignal: controller.signal,
      },
    });

    const rawText = (response?.text || '').trim();
    const cleanedJson = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    const parsed = JSON.parse(cleanedJson);
    const normalized = normalizeAiPayload(parsed, new Set(allowedTopics), modelName, fallback);

    if (insightsCache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = insightsCache.keys().next().value;
      if (oldestKey) insightsCache.delete(oldestKey);
    }
    insightsCache.set(cacheKey, { createdAt: Date.now(), payload: normalized });

    return { ...normalized, cached: false };
  } catch (err) {
    console.warn(`[AI Insights Fallback]: ${err?.message || 'Gemini unavailable'}`);
    return fallback;
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

module.exports = {
  generateAnalyticsAiInsights,
  buildDeterministicInsights,
  sanitizeRoute,
};
