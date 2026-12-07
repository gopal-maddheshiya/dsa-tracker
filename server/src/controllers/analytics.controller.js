const mongoose = require('mongoose');
const Problem = require('../models/Problem');
const Attempt = require('../models/Attempt');
const User = require('../models/User');
const { calculatePriorityScore } = require('../utils/priorityScore');
const { generateAnalyticsAiInsights } = require('../services/aiInsightsService');

function resolveTimeZone(rawTz) {
  if (rawTz && typeof rawTz === 'string') {
    try {
      Intl.DateTimeFormat('en-US', { timeZone: rawTz.trim() });
      return rawTz.trim();
    } catch (_) {
      // Fallback to UTC
    }
  }
  return 'UTC';
}

function formatDateInTimeZone(date, timeZone = 'UTC') {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

/**
 * @desc    Get dashboard summary statistics
 * @route   GET /api/analytics/summary
 * @access  Private (requireAuth)
 */
const getSummary = async (req, res, next) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.userId);

    // Parallel counts and aggregations
    const [
      totalProblems,
      totalAttempted,
      totalSolved,
      solvedProblemsAgg,
      difficultyAggregation,
    ] = await Promise.all([
      Problem.countDocuments({ userId }),
      Attempt.countDocuments({ userId }),
      Attempt.countDocuments({ userId, status: 'solved' }),
      Problem.aggregate([
        { $match: { userId } },
        {
          $lookup: {
            from: 'attempts',
            let: { pId: '$_id', uId: '$userId' },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ['$problemId', '$$pId'] },
                      { $eq: ['$userId', '$$uId'] },
                    ],
                  },
                },
              },
              { $sort: { attemptedAt: -1, _id: -1 } },
              { $limit: 1 },
              { $project: { _id: 0, status: 1 } },
            ],
            as: 'latestAttemptArray',
          },
        },
        {
          $match: {
            'latestAttemptArray.0.status': 'solved',
          },
        },
        { $count: 'count' },
      ]),
      Problem.aggregate([
        { $match: { userId } },
        { $group: { _id: '$difficulty', count: { $sum: 1 } } },
      ]),
    ]);

    const solvedProblemsCount = solvedProblemsAgg?.[0]?.count || 0;

    // Map difficulty counts ensuring all 3 standard categories exist
    const diffMap = { easy: 0, medium: 0, hard: 0 };
    difficultyAggregation.forEach((item) => {
      const key = (item._id || '').toLowerCase();
      if (diffMap[key] !== undefined) {
        diffMap[key] = item.count;
      }
    });

    const difficultyBreakdown = [
      { difficulty: 'easy', count: diffMap.easy },
      { difficulty: 'medium', count: diffMap.medium },
      { difficulty: 'hard', count: diffMap.hard },
    ];

    return res.status(200).json({
      success: true,
      data: {
        totalProblems,
        totalAttempted,
        totalSolved,
        solvedProblemsCount,
        difficultyBreakdown,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get topic weakness rankings and struggle ratios
 * @route   GET /api/analytics/topics
 * @access  Private (requireAuth)
 */
const getTopicAnalytics = async (req, res, next) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.userId);

    const pipeline = [
      // 1. Filter problems strictly owned by authenticated user
      { $match: { userId } },
      // 2. Unwind topics to evaluate each topic individually
      { $unwind: '$topics' },
      // 3. Lookup user's attempt records for each problem
      {
        $lookup: {
          from: 'attempts',
          let: { pId: '$_id', uId: '$userId' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$problemId', '$$pId'] },
                    { $eq: ['$userId', '$$uId'] },
                  ],
                },
              },
            },
          ],
          as: 'matchedAttempts',
        },
      },
      // 4. Unwind matched attempts
      { $unwind: '$matchedAttempts' },
      // 5. Group by topic
      {
        $group: {
          _id: '$topics',
          totalAttempts: { $sum: 1 },
          struggledCount: {
            $sum: {
              $cond: [{ $eq: ['$matchedAttempts.status', 'struggled'] }, 1, 0],
            },
          },
        },
      },
      // 6. Project clean fields with divide-by-zero safety
      {
        $project: {
          _id: 0,
          topic: '$_id',
          totalAttempts: 1,
          struggledCount: 1,
          struggleRatio: {
            $cond: [
              { $gt: ['$totalAttempts', 0] },
              { $divide: ['$struggledCount', '$totalAttempts'] },
              0,
            ],
          },
        },
      },
      // 7. Sort: struggleRatio desc, totalAttempts desc, topic asc (deterministic tie-breaker)
      {
        $sort: {
          struggleRatio: -1,
          totalAttempts: -1,
          topic: 1,
        },
      },
    ];

    const results = await Problem.aggregate(pipeline);

    // Assign weaknessRank (1, 2, 3...) and preserve precision
    const topics = results.map((item, index) => ({
      topic: item.topic,
      totalAttempts: item.totalAttempts,
      struggledCount: item.struggledCount,
      struggleRatio: Math.round(item.struggleRatio * 10000) / 10000,
      weaknessRank: index + 1,
    }));

    return res.status(200).json({
      success: true,
      data: {
        topics,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get practice trend over time (weekly solved counts)
 * @route   GET /api/analytics/trend
 * @access  Private (requireAuth)
 */
const getTrend = async (req, res, next) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.userId);
    const userTimezone = resolveTimeZone(req.query.tz || req.query.timezone);

    const makeWeeklyPipeline = (matchFilter) => [
      { $match: matchFilter },
      {
        $group: {
          _id: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: {
                $dateTrunc: {
                  date: '$attemptedAt',
                  unit: 'week',
                  timezone: userTimezone,
                  startOfWeek: 'monday',
                },
              },
              timezone: userTimezone,
            },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          _id: 0,
          date: '$_id',
          count: 1,
        },
      },
    ];

    const [trend, attemptTrend] = await Promise.all([
      Attempt.aggregate(makeWeeklyPipeline({ userId, status: 'solved' })),
      Attempt.aggregate(makeWeeklyPipeline({ userId })),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        trend,
        attemptTrend,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get daily practice activity calendar (Heatmap)
 * @route   GET /api/analytics/heatmap
 * @access  Private (requireAuth)
 */
const getHeatmap = async (req, res, next) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.userId);
    const userTimezone = resolveTimeZone(req.query.tz || req.query.timezone);

    const pipeline = [
      // 1. Filter attempts belonging strictly to authenticated user
      { $match: { userId } },
      // 2. Group by calendar date (YYYY-MM-DD) in user's detected timezone
      {
        $group: {
          _id: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$attemptedAt',
              timezone: userTimezone,
            },
          },
          count: { $sum: 1 },
        },
      },
      // 3. Chronological sorting
      { $sort: { _id: 1 } },
      // 4. Project clean output
      {
        $project: {
          _id: 0,
          date: '$_id',
          count: 1,
        },
      },
    ];

    const heatmap = await Attempt.aggregate(pipeline);

    return res.status(200).json({
      success: true,
      data: {
        heatmap,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get spaced-repetition revision queue prioritized by Leitner formula
 * @route   GET /api/analytics/revision-queue
 * @access  Private (requireAuth)
 */
const getRevisionQueue = async (req, res, next) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.userId);

    // Support injectable 'now' timestamp for deterministic unit testing
    let referenceTime = new Date();
    if (req.query.now) {
      const parsedNow = new Date(req.query.now);
      if (Number.isNaN(parsedNow.getTime())) {
        return res.status(400).json({
          success: false,
          message: 'Invalid reference timestamp format',
        });
      }
      referenceTime = parsedNow;
    }

    const pipeline = [
      // 1. Match problems belonging to authenticated user
      { $match: { userId } },
      // 2. Lookup single most recent attempt
      {
        $lookup: {
          from: 'attempts',
          let: { pId: '$_id', uId: '$userId' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$problemId', '$$pId'] },
                    { $eq: ['$userId', '$$uId'] },
                  ],
                },
              },
            },
            { $sort: { attemptedAt: -1, _id: -1 } },
            { $limit: 1 },
          ],
          as: 'latestAttemptArray',
        },
      },
      // 3. Exclude problems with zero attempts (cannot be due for revision yet)
      {
        $match: {
          'latestAttemptArray.0': { $exists: true },
        },
      },
      // 4. Project required fields and latest attempt
      {
        $project: {
          title: 1,
          platform: 1,
          link: 1,
          difficulty: 1,
          topics: 1,
          latestAttempt: { $arrayElemAt: ['$latestAttemptArray', 0] },
        },
      },
    ];

    const [problemsWithLatest, userDoc] = await Promise.all([
      Problem.aggregate(pipeline),
      User.findById(userId).select('reviewPreset').lean(),
    ]);
    const reviewPreset = userDoc?.reviewPreset || 'balanced';

    // Compute priority score for each problem using the user's spaced repetition preset
    const queue = problemsWithLatest.map((p) => {
      const latest = p.latestAttempt;
      const scoreData = calculatePriorityScore(
        latest.status,
        latest.attemptedAt,
        referenceTime,
        reviewPreset
      );

      return {
        id: p._id.toString(),
        title: p.title,
        platform: p.platform || 'other',
        link: p.link || '',
        difficulty: p.difficulty,
        topics: p.topics,
        latestStatus: latest.status,
        lastAttemptedAt: latest.attemptedAt,
        daysSinceLastAttempt: scoreData.daysSinceLastAttempt,
        intervalDays: scoreData.intervalDays,
        struggleWeight: scoreData.struggleWeight,
        priorityScore: scoreData.priorityScore,
        isCoolingDown: scoreData.isCoolingDown,
        cooldownHoursRemaining: scoreData.cooldownHoursRemaining,
      };
    });

    // Sort descending by priorityScore, tie-break by daysSinceLastAttempt desc, then title asc
    queue.sort((a, b) => {
      if (b.priorityScore !== a.priorityScore) {
        return b.priorityScore - a.priorityScore;
      }
      if (b.daysSinceLastAttempt !== a.daysSinceLastAttempt) {
        return b.daysSinceLastAttempt - a.daysSinceLastAttempt;
      }
      return a.title.localeCompare(b.title);
    });

    // Respect optional ?limit= query param (default 20, capped at 100)
    const rawLimit = Number(req.query?.limit);
    const maxItems =
      Number.isInteger(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 100) : 20;
    const topQueue = queue.slice(0, maxItems);

    return res.status(200).json({
      success: true,
      data: {
        queue: topQueue,
      },
    });
  } catch (error) {
    next(error);
  }
};

function getWeekStartInTimeZone(date, timeZone = 'UTC') {
  const localDateStr = formatDateInTimeZone(date, timeZone);
  const utcMidnight = Date.parse(`${localDateStr}T00:00:00.000Z`);
  const day = new Date(utcMidnight).getUTCDay();
  const offsetToMonday = day === 0 ? 6 : day - 1;
  return new Date(utcMidnight - offsetToMonday * 86400000).toISOString().slice(0, 10);
}

/**
 * Shared computation helper for both GET /api/analytics/advanced and POST /api/analytics/ai-insights.
 */
async function computeAdvancedAnalyticsData({ userId, scope = 'all', userTimezone = 'UTC' }) {
  let dateMatch = {};
  if (scope === '30d') {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    dateMatch = { attemptedAt: { $gte: d } };
  } else if (scope === '90d') {
    const d = new Date();
    d.setDate(d.getDate() - 90);
    dateMatch = { attemptedAt: { $gte: d } };
  }

  // 1. Fetch user problems with basic info
  const problems = await Problem.find({ userId }).lean();
  const problemMap = new Map();
  problems.forEach((p) => problemMap.set(p._id.toString(), p));

  // 2. Fetch attempts in scope with deterministic tie-breaker
  const attempts = await Attempt.find({ userId, ...dateMatch }).sort({ attemptedAt: 1, _id: 1 }).lean();

  // 3. Time-to-solve stats (consistently computed on solved attempts)
  const solvedAttemptsWithTime = attempts.filter(
    (a) => a.status === 'solved' && typeof a.timeTakenMinutes === 'number' && a.timeTakenMinutes >= 0
  );
  const allTimedMinutes = attempts
    .filter((a) => typeof a.timeTakenMinutes === 'number' && a.timeTakenMinutes >= 0)
    .reduce((sum, a) => sum + a.timeTakenMinutes, 0);
  const solvedTimeTotal = solvedAttemptsWithTime.reduce((sum, a) => sum + a.timeTakenMinutes, 0);
  const avgTimeMinutes =
    solvedAttemptsWithTime.length > 0 ? Math.round(solvedTimeTotal / solvedAttemptsWithTime.length) : 0;

  // Time & solved breakdown by difficulty (uses latest status per problem in scope)
  const diffTimeMap = { easy: [], medium: [], hard: [] };
  const diffTracked = { easy: 0, medium: 0, hard: 0 };
  const diffSolvedIds = { easy: new Set(), medium: new Set(), hard: new Set() };

  const scopedProblemsList =
    scope === 'all'
      ? problems
      : problems.filter((p) => attempts.some((a) => a.problemId?.toString() === p._id.toString()));

  scopedProblemsList.forEach((p) => {
    const d = (p.difficulty || '').toLowerCase();
    if (d in diffTracked) diffTracked[d] += 1;
  });

  const latestStatusByProblem = new Map();
  attempts.forEach((a) => {
    const pid = a.problemId?.toString();
    if (pid) latestStatusByProblem.set(pid, a.status);
  });

  solvedAttemptsWithTime.forEach((a) => {
    const p = problemMap.get(a.problemId?.toString());
    if (p && p.difficulty && diffTimeMap[p.difficulty.toLowerCase()]) {
      diffTimeMap[p.difficulty.toLowerCase()].push(a.timeTakenMinutes);
    }
  });

  latestStatusByProblem.forEach((latestStat, pid) => {
    if (latestStat !== 'solved') return;
    const p = problemMap.get(pid);
    const d = (p?.difficulty || '').toLowerCase();
    if (d in diffSolvedIds) {
      diffSolvedIds[d].add(pid);
    }
  });

  const avgTimeByDifficulty = {
    easy: diffTimeMap.easy.length > 0 ? Math.round(diffTimeMap.easy.reduce((s, v) => s + v, 0) / diffTimeMap.easy.length) : 0,
    medium: diffTimeMap.medium.length > 0 ? Math.round(diffTimeMap.medium.reduce((s, v) => s + v, 0) / diffTimeMap.medium.length) : 0,
    hard: diffTimeMap.hard.length > 0 ? Math.round(diffTimeMap.hard.reduce((s, v) => s + v, 0) / diffTimeMap.hard.length) : 0,
  };

  const fastestSolveMinutes =
    solvedAttemptsWithTime.length > 0
      ? Math.min(...solvedAttemptsWithTime.map((a) => a.timeTakenMinutes))
      : null;

  const difficultyBreakdown = {
    Easy: {
      tracked: diffTracked.easy,
      solved: Math.min(diffSolvedIds.easy.size, diffTracked.easy),
      avgMinutes: avgTimeByDifficulty.easy,
      targetMinutes: 15,
    },
    Medium: {
      tracked: diffTracked.medium,
      solved: Math.min(diffSolvedIds.medium.size, diffTracked.medium),
      avgMinutes: avgTimeByDifficulty.medium,
      targetMinutes: 30,
    },
    Hard: {
      tracked: diffTracked.hard,
      solved: Math.min(diffSolvedIds.hard.size, diffTracked.hard),
      avgMinutes: avgTimeByDifficulty.hard,
      targetMinutes: 50,
    },
  };

  // Approach quality breakdown (only coded attempts or explicit non-default approach selections)
  const approachCounts = { optimal: 0, better: 0, brute_force: 0, other: 0 };
  let totalCoded = 0;
  attempts.forEach((a) => {
    const hasCode = typeof a.code === 'string' && a.code.trim().length > 0;
    const app = (a.approach || 'optimal').toLowerCase();
    if (hasCode || (a.approach && app !== 'optimal')) {
      totalCoded += 1;
      if (app in approachCounts) {
        approachCounts[app] += 1;
      } else {
        approachCounts.other += 1;
      }
    }
  });

  // 4. Platform breakdown (scoped to practiced problems in window when scope !== 'all')
  const platformMap = {};
  let platformTotal = 0;
  if (scope === 'all') {
    problems.forEach((p) => {
      const plat = (p.platform || 'other').toLowerCase();
      platformMap[plat] = (platformMap[plat] || 0) + 1;
      platformTotal += 1;
    });
  } else {
    const scopedProblemIds = new Set(attempts.map((a) => a.problemId?.toString()).filter(Boolean));
    scopedProblemIds.forEach((pid) => {
      const p = problemMap.get(pid);
      if (p) {
        const plat = (p.platform || 'other').toLowerCase();
        platformMap[plat] = (platformMap[plat] || 0) + 1;
        platformTotal += 1;
      }
    });
  }

  const platformDistribution = Object.entries(platformMap)
    .map(([platform, count]) => ({
      platform,
      count,
      percentage: platformTotal > 0 ? Math.round((count / platformTotal) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  // Scoped weekly progress trend (attempts vs solved attempts per week)
  const weeklyMap = new Map();
  attempts.forEach((a) => {
    if (!a.attemptedAt) return;
    const weekStart = getWeekStartInTimeZone(new Date(a.attemptedAt), userTimezone);
    if (!weeklyMap.has(weekStart)) {
      weeklyMap.set(weekStart, { weekStart, attempts: 0, solved: 0 });
    }
    const bucket = weeklyMap.get(weekStart);
    bucket.attempts += 1;
    if (a.status === 'solved') {
      bucket.solved += 1;
    }
  });
  const weeklyTrend = Array.from(weeklyMap.values()).sort((a, b) => a.weekStart.localeCompare(b.weekStart));

  // 5. First-try vs repeat accuracy & recall
  const problemAttemptsMap = new Map();
  attempts.forEach((a) => {
    const pid = a.problemId ? a.problemId.toString() : null;
    if (!pid) return;
    if (!problemAttemptsMap.has(pid)) {
      problemAttemptsMap.set(pid, []);
    }
    problemAttemptsMap.get(pid).push(a);
  });

  let firstTryCount = 0;
  let repeatSolvedCount = 0;
  let stillStrugglingCount = 0;
  const totalAttemptedProblems = problemAttemptsMap.size;
  let repeatAttemptsTotal = 0;
  let repeatAttemptsSolved = 0;

  problemAttemptsMap.forEach((pAttempts) => {
    const first = pAttempts[0];
    if (first.status === 'solved') {
      firstTryCount += 1;
    } else if (pAttempts.some((a) => a.status === 'solved')) {
      repeatSolvedCount += 1;
    } else {
      stillStrugglingCount += 1;
    }

    if (pAttempts.length > 1) {
      for (let i = 1; i < pAttempts.length; i++) {
        repeatAttemptsTotal += 1;
        if (pAttempts[i].status === 'solved') {
          repeatAttemptsSolved += 1;
        }
      }
    }
  });

  const firstTryAccuracyPct = totalAttemptedProblems > 0 ? Math.round((firstTryCount / totalAttemptedProblems) * 100) : 0;
  const retentionRatePct =
    repeatAttemptsTotal > 0
      ? Math.round((repeatAttemptsSolved / repeatAttemptsTotal) * 100)
      : null;

  // 6. Day of week productivity rhythm (scoped to selected time range in user timezone)
  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const weekdayFormatter = new Intl.DateTimeFormat('en-US', {
    timeZone: userTimezone,
    weekday: 'short',
  });
  const dayCounts = [0, 0, 0, 0, 0, 0, 0];
  let weekdayCount = 0;
  let weekendCount = 0;

  attempts.forEach((a) => {
    const d = new Date(a.attemptedAt);
    const shortDay = weekdayFormatter.format(d);
    const dayIdx = daysOfWeek.indexOf(shortDay);
    if (dayIdx >= 0) {
      dayCounts[dayIdx] += 1;
      if (dayIdx === 0 || dayIdx === 6) {
        weekendCount += 1;
      } else {
        weekdayCount += 1;
      }
    }
  });

  let peakDayIdx = -1;
  let maxDayCount = 0;
  dayCounts.forEach((c, idx) => {
    if (c > maxDayCount) {
      maxDayCount = c;
      peakDayIdx = idx;
    }
  });
  const peakDayLabel = peakDayIdx >= 0 ? daysOfWeek[peakDayIdx] : null;

  // Streaks represent all-time consistency and discipline in user timezone
  let allAttemptsForStreak = attempts;
  if (scope !== 'all') {
    allAttemptsForStreak = await Attempt.find({ userId }).select('attemptedAt').lean();
  }

  const uniqueActiveDates = new Set();
  allAttemptsForStreak.forEach((a) => {
    if (a.attemptedAt) {
      uniqueActiveDates.add(formatDateInTimeZone(new Date(a.attemptedAt), userTimezone));
    }
  });

  const sortedDates = Array.from(uniqueActiveDates).sort();
  let currentStreak = 0;
  let longestStreak = 0;
  let tempStreak = 0;

  if (sortedDates.length > 0) {
    const todayStr = formatDateInTimeZone(new Date(), userTimezone);
    const todayMidnightUtc = Date.parse(`${todayStr}T00:00:00.000Z`);
    const yesterdayStr = new Date(todayMidnightUtc - 86400000).toISOString().slice(0, 10);

    for (let i = 0; i < sortedDates.length; i++) {
      if (i === 0) {
        tempStreak = 1;
      } else {
        const prevMs = Date.parse(`${sortedDates[i - 1]}T00:00:00.000Z`);
        const currMs = Date.parse(`${sortedDates[i]}T00:00:00.000Z`);
        const diffDays = Math.round((currMs - prevMs) / 86400000);
        if (diffDays === 1) {
          tempStreak += 1;
        } else {
          tempStreak = 1;
        }
      }
      if (tempStreak > longestStreak) {
        longestStreak = tempStreak;
      }
    }

    const lastActive = sortedDates[sortedDates.length - 1];
    if (lastActive === todayStr || lastActive === yesterdayStr) {
      currentStreak = 1;
      for (let i = sortedDates.length - 1; i > 0; i--) {
        const currMs = Date.parse(`${sortedDates[i]}T00:00:00.000Z`);
        const prevMs = Date.parse(`${sortedDates[i - 1]}T00:00:00.000Z`);
        const diffDays = Math.round((currMs - prevMs) / 86400000);
        if (diffDays === 1) {
          currentStreak += 1;
        } else {
          break;
        }
      }
    }
  }

  // 7. Topic Mastery Matrix (case-insensitive topic grouping + latest status in scope)
  const topicStatsMap = new Map();
  problems.forEach((p) => {
    const pid = p._id?.toString();
    if (Array.isArray(p.topics)) {
      const seenInProblem = new Set();
      p.topics.forEach((rawTopic) => {
        const cleanTopic = String(rawTopic || '').trim();
        const key = cleanTopic.toLowerCase();
        if (!key || seenInProblem.has(key)) return;
        seenInProblem.add(key);
        if (!topicStatsMap.has(key)) {
          topicStatsMap.set(key, {
            topic: cleanTopic,
            problemCount: 0,
            totalAttempts: 0,
            solvedAttempts: 0,
            solvedProblemIds: new Set(),
            times: [],
          });
        }
        topicStatsMap.get(key).problemCount += 1;
        if (pid && latestStatusByProblem.get(pid) === 'solved') {
          topicStatsMap.get(key).solvedProblemIds.add(pid);
        }
      });
    }
  });

  attempts.forEach((a) => {
    const pid = a.problemId?.toString();
    const p = problemMap.get(pid);
    if (p && Array.isArray(p.topics)) {
      const seenInProblem = new Set();
      p.topics.forEach((rawTopic) => {
        const key = String(rawTopic || '').trim().toLowerCase();
        if (!key || seenInProblem.has(key)) return;
        seenInProblem.add(key);
        const stat = topicStatsMap.get(key);
        if (stat) {
          stat.totalAttempts += 1;
          if (a.status === 'solved') {
            stat.solvedAttempts += 1;
          }
          if (typeof a.timeTakenMinutes === 'number' && a.timeTakenMinutes >= 0) {
            stat.times.push(a.timeTakenMinutes);
          }
        }
      });
    }
  });

  const topicMastery = Array.from(topicStatsMap.values())
    .map((item) => {
      const solvedProblemsCount = Math.min(item.solvedProblemIds.size, item.problemCount);
      const solveRate = item.totalAttempts > 0 ? Math.round((item.solvedAttempts / item.totalAttempts) * 100) : 0;
      const avgTime = item.times.length > 0 ? Math.round(item.times.reduce((s, v) => s + v, 0) / item.times.length) : 0;
      let masteryTier = 'Needs Practice';
      if (solveRate >= 80 && item.totalAttempts >= 2) {
        masteryTier = 'Mastered';
      } else if (solveRate >= 50) {
        masteryTier = 'Proficient';
      }
      return {
        topic: item.topic,
        problemCount: item.problemCount,
        totalAttempts: item.totalAttempts,
        solvedAttempts: item.solvedAttempts,
        solvedProblemsCount,
        solveRate,
        avgTimeMinutes: avgTime,
        masteryTier,
      };
    })
    .sort((a, b) => b.totalAttempts - a.totalAttempts);

  return {
    scope,
    totalTrackedProblems: problems.length,
    timeStats: {
      avgTimeMinutes,
      avgSolveTimeMinutes: avgTimeMinutes,
      totalTimeMinutes: allTimedMinutes,
      totalMinutes: allTimedMinutes,
      totalHours: (allTimedMinutes / 60).toFixed(1),
      avgTimeByDifficulty,
      timeByDifficulty: {
        Easy: avgTimeByDifficulty.easy,
        Medium: avgTimeByDifficulty.medium,
        Hard: avgTimeByDifficulty.hard,
      },
      fastestSolveMinutes,
    },
    difficultyBreakdown,
    approachBreakdown: {
      ...approachCounts,
      totalCoded,
    },
    weeklyTrend,
    platformDistribution: platformDistribution.map((p) => ({
      platform:
        p.platform === 'leetcode'
          ? 'LeetCode'
          : p.platform === 'gfg'
          ? 'GeeksforGeeks'
          : p.platform === 'codeforces'
          ? 'Codeforces'
          : p.platform === 'hackerrank'
          ? 'HackerRank'
          : p.platform === 'codechef'
          ? 'CodeChef'
          : p.platform.charAt(0).toUpperCase() + p.platform.slice(1),
      count: p.count,
      percentage: p.percentage,
    })),
    accuracyMetrics: {
      totalAttempted: totalAttemptedProblems,
      totalAttemptedProblems,
      firstTrySolves: firstTryCount,
      firstTryCount,
      multiAttemptSolves: repeatSolvedCount,
      repeatSolvedCount,
      strugglingSolves: stillStrugglingCount,
      stillStrugglingCount,
      firstTryAccuracyPct,
      retentionRatePct,
    },
    rhythmMetrics: {
      daysOfWeek: daysOfWeek.map((label, idx) => ({
        day: label,
        count: dayCounts[idx],
      })),
      dayOfWeekActivity: daysOfWeek.map((label, idx) => ({
        day: label,
        count: dayCounts[idx],
      })),
      peakDay: peakDayLabel,
      peakProductivityDay: peakDayLabel,
      weekdayCount,
      weekendCount,
      currentStreak,
      longestStreak: Math.max(longestStreak, currentStreak),
    },
    topicMastery: topicMastery.map((item) => ({
      ...item,
      solvedCount: item.solvedProblemsCount,
      totalProblems: item.problemCount,
      successRate: item.solveRate,
      confidenceScore: Math.min(100, Math.round(item.solveRate * 0.7 + Math.min(item.totalAttempts * 5, 30))),
    })),
  };
}

/**
 * @desc    Get in-depth analytics not shown on the main dashboard
 * @route   GET /api/analytics/advanced
 * @access  Private (requireAuth)
 */
const getAdvancedAnalytics = async (req, res, next) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.userId);
    const scope = ['30d', '90d', 'all'].includes(req.query.scope) ? req.query.scope : 'all';
    const userTimezone = resolveTimeZone(req.query.tz || req.query.timezone);

    const data = await computeAdvancedAnalyticsData({ userId, scope, userTimezone });
    return res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Generate personalized Gemini AI DSA study insights grounded in user telemetry
 * @route   POST /api/analytics/ai-insights
 * @access  Private (requireAuth)
 */
const getAiInsights = async (req, res, next) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.userId);
    const rawScope = req.body?.scope || req.query?.scope;
    const scope = ['30d', '90d', 'all'].includes(rawScope) ? rawScope : 'all';
    const refresh = Boolean(req.body?.refresh);
    const userTimezone = resolveTimeZone(req.body?.tz || req.query?.tz);

    const [analyticsData, userDoc, latestByProblem] = await Promise.all([
      computeAdvancedAnalyticsData({ userId, scope, userTimezone }),
      User.findById(userId).select('targetRole preferredLanguage reviewPreset').lean(),
      Problem.aggregate([
        { $match: { userId } },
        {
          $lookup: {
            from: 'attempts',
            let: { pId: '$_id', uId: '$userId' },
            pipeline: [
              { $match: { $expr: { $and: [{ $eq: ['$problemId', '$$pId'] }, { $eq: ['$userId', '$$uId'] }] } } },
              { $sort: { attemptedAt: -1, _id: -1 } },
              { $limit: 1 },
            ],
            as: 'latestAttempt',
          },
        },
        { $unwind: { path: '$latestAttempt', preserveNullAndEmptyArrays: false } },
      ]),
    ]);

    const reviewPreset = userDoc?.reviewPreset || 'balanced';
    const nowDate = new Date();
    let overdueCount = 0;
    latestByProblem.forEach((item) => {
      const scoreInfo = calculatePriorityScore(item.latestAttempt.status, item.latestAttempt.attemptedAt, nowDate, reviewPreset);
      if (scoreInfo.daysSinceLastAttempt >= scoreInfo.intervalDays) {
        overdueCount += 1;
      }
    });

    const attemptedTopics = analyticsData.topicMastery.filter((t) => t.totalAttempts > 0);
    const weakTopics = [...attemptedTopics]
      .sort((a, b) => a.successRate - b.successRate || b.totalAttempts - a.totalAttempts)
      .slice(0, 3);
    const strongTopics = [...attemptedTopics]
      .filter((t) => t.successRate >= 60)
      .sort((a, b) => b.successRate - a.successRate || b.solvedCount - a.solvedCount)
      .slice(0, 3);

    const insights = await generateAnalyticsAiInsights({
      userId: userId.toString(),
      scope,
      refresh,
      context: {
        totalTracked: analyticsData.totalTrackedProblems,
        totalAttemptedProblems: analyticsData.accuracyMetrics.totalAttemptedProblems,
        firstTryAccuracyPct: analyticsData.accuracyMetrics.firstTryAccuracyPct,
        avgSolveTimeMinutes: analyticsData.timeStats.avgSolveTimeMinutes,
        retentionRatePct: analyticsData.accuracyMetrics.retentionRatePct,
        difficultyBreakdown: analyticsData.difficultyBreakdown,
        approachBreakdown: analyticsData.approachBreakdown,
        weakTopics,
        strongTopics,
        overdueCount,
        currentStreak: analyticsData.rhythmMetrics.currentStreak,
        targetRole: userDoc?.targetRole || 'Software Engineer',
        preferredLanguage: userDoc?.preferredLanguage || 'Java',
      },
    });

    return res.status(200).json({
      success: true,
      data: insights,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSummary,
  getTopicAnalytics,
  getTrend,
  getHeatmap,
  getRevisionQueue,
  getAdvancedAnalytics,
  getAiInsights,
};
