import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  BarChart2,
  Clock,
  Zap,
  Calendar,
  Flame,
  AlertTriangle,
  RotateCw,
  Cpu,
  Loader2,
  TrendingUp,
} from 'lucide-react';
import { getAdvanced, getAiInsights } from '../api/analytics.api.js';
import { formatWeeklyDate } from '../lib/analyticsUtils.js';
import { animateStaggerReveal, animateScaleBars } from '../lib/motion.js';
import AiCoachCard from '../components/analytics/AiCoachCard.jsx';
import ApproachDifficultyCard from '../components/analytics/ApproachDifficultyCard.jsx';
import TopicMasteryTable from '../components/analytics/TopicMasteryTable.jsx';

const PLATFORM_BAR_COLORS = {
  LeetCode: 'bg-amber-500',
  GeeksforGeeks: 'bg-emerald-500',
  CodeChef: 'bg-cyan-500',
  Codeforces: 'bg-blue-500',
  HackerRank: 'bg-teal-500',
  InterviewBit: 'bg-rose-500',
  Other: 'bg-zinc-500',
};

function TrendTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const pt = payload[0]?.payload;
  return (
    <div className="bg-surface-elevated/95 backdrop-blur-md border border-line rounded-xl px-3 py-2 shadow-elevated text-xs font-mono tabular-nums space-y-0.5">
      <div className="font-semibold text-text">{formatWeeklyDate(pt?.weekStart)} week</div>
      <div className="text-accent">Solved: {pt?.solved ?? 0}</div>
      <div className="text-text-secondary">Attempts: {pt?.attempts ?? 0}</div>
    </div>
  );
}

export default function AnalyticsPage() {
  const [scope, setScope] = useState('all'); // '30d' | '90d' | 'all'
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Gemini AI Coach state
  const [aiInsights, setAiInsights] = useState(null);
  const [aiLoading, setAiLoading] = useState(true);
  const [aiError, setAiError] = useState(null);

  // Compact switcher inside Practice Habits card
  const [habitTab, setHabitTab] = useState('days'); // 'days' | 'platforms'

  const reqSeqRef = useRef(0);
  const aiSeqRef = useRef(0);
  const analyticsRef = useRef(null);

  const loadAi = useCallback(async (selectedScope, forceRefresh = false) => {
    const seq = ++aiSeqRef.current;
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await getAiInsights({ scope: selectedScope, refresh: forceRefresh });
      if (seq === aiSeqRef.current) {
        setAiInsights(res.data);
      }
    } catch (err) {
      if (seq === aiSeqRef.current) {
        setAiError(err?.response?.data?.message || err?.message || 'Unable to generate AI insight right now');
      }
    } finally {
      if (seq === aiSeqRef.current) {
        setAiLoading(false);
      }
    }
  }, []);

  const loadData = useCallback(
    async (selectedScope) => {
      const seq = ++reqSeqRef.current;
      setLoading(true);
      setError(null);
      loadAi(selectedScope, false);

      try {
        const res = await getAdvanced({ scope: selectedScope });
        if (seq === reqSeqRef.current) {
          setData(res.data);
        }
      } catch (err) {
        if (seq === reqSeqRef.current) {
          setError(err?.response?.data?.message || err?.message || 'Failed to load analytics');
        }
      } finally {
        if (seq === reqSeqRef.current) {
          setLoading(false);
        }
      }
    },
    [loadAi]
  );

  useEffect(() => {
    loadData(scope);
  }, [scope, loadData]);

  useEffect(() => {
    if (loading || error || !data || !analyticsRef.current) return;
    const cleanSections = animateStaggerReveal(analyticsRef.current, '[data-gsap-section]', {
      y: 12,
      duration: 0.3,
      stagger: 0.045,
    });
    const cleanBarsX = animateScaleBars(analyticsRef.current, '[data-gsap-bar-x]', 'x');
    const cleanBarsY = animateScaleBars(analyticsRef.current, '[data-gsap-bar-y]', 'y');
    return () => {
      cleanSections();
      cleanBarsX();
      cleanBarsY();
    };
  }, [loading, error, data]);

  const maxRhythmCount = useMemo(() => {
    if (!data?.rhythmMetrics?.dayOfWeekActivity) return 1;
    return Math.max(...data.rhythmMetrics.dayOfWeekActivity.map((d) => d.count), 1);
  }, [data?.rhythmMetrics?.dayOfWeekActivity]);

  const weeklyTrend = useMemo(() => {
    return Array.isArray(data?.weeklyTrend) ? data.weeklyTrend : [];
  }, [data?.weeklyTrend]);

  return (
    <div ref={analyticsRef} className="space-y-6 sm:space-y-7 max-w-6xl mx-auto pb-16">
      {/* Header & Time Scope Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-line pb-4">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-mono font-semibold text-accent uppercase tracking-wider mb-1">
            <BarChart2 className="w-3.5 h-3.5" />
            <span>Performance & AI Insights</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-text tracking-tight">
            Practice Analytics
          </h1>
          <p className="text-xs sm:text-sm text-text-secondary mt-0.5">
            Track solving speed, approach quality, topic strength, and Gemini AI study steps.
          </p>
        </div>

        <div
          role="group"
          aria-label="Analytics time scope"
          className="flex flex-wrap items-center gap-0.5 p-1 rounded-xl bg-surface-2 border border-line self-start sm:self-auto shadow-xs"
        >
          {[
            { id: '30d', label: '30 Days' },
            { id: '90d', label: '90 Days' },
            { id: 'all', label: 'All Time' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={scope === tab.id}
              onClick={() => setScope(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                scope === tab.id
                  ? 'bg-accent text-white font-semibold shadow-xs'
                  : 'text-text-secondary hover:text-text hover:bg-surface-hover'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="py-24 flex flex-col items-center justify-center space-y-3">
          <Loader2 className="w-8 h-8 text-accent animate-spin" />
          <p className="text-xs text-text-secondary font-mono">Loading practice analytics...</p>
        </div>
      ) : error ? (
        <div className="p-6 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-center space-y-3">
          <AlertTriangle className="w-8 h-8 text-rose-700 dark:text-rose-400 mx-auto" />
          <p className="text-sm font-semibold text-rose-700 dark:text-rose-400">{error}</p>
          <button
            type="button"
            onClick={() => loadData(scope)}
            className="px-4 py-2 rounded-xl bg-surface-2 hover:bg-surface-hover border border-line text-xs font-medium text-text hover:border-accent transition-colors"
          >
            Retry Loading
          </button>
        </div>
      ) : (
        <>
          {/* 1. COMPACT KPI HEADLINE STRIP (2x2 on Phone, 4-col on Desktop) */}
          <div data-gsap-section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {/* Avg Solve Speed */}
            <div className="p-3.5 sm:p-5 rounded-2xl specular-card flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider truncate">
                  Avg Speed
                </span>
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-accent/10 text-accent flex items-center justify-center shrink-0">
                  <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </div>
              </div>
              <div className="mt-2 sm:mt-3">
                <div className="flex items-baseline gap-1 flex-wrap">
                  <span className="text-xl sm:text-3xl font-extrabold text-text font-mono tabular-nums">
                    {data?.timeStats?.avgSolveTimeMinutes || 0}m
                  </span>
                  <span className="text-[11px] text-text-secondary">/ problem</span>
                </div>
                <div className="text-[10.5px] sm:text-[11px] text-muted mt-1 truncate">
                  Fastest:{' '}
                  <span className="text-emerald-700 dark:text-emerald-400 font-semibold font-mono">
                    {data?.timeStats?.fastestSolveMinutes != null
                      ? `${data.timeStats.fastestSolveMinutes}m`
                      : '—'}
                  </span>
                </div>
              </div>
            </div>

            {/* First-Try Pass Rate */}
            <div className="p-3.5 sm:p-5 rounded-2xl specular-card flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider truncate">
                  1st-Try Pass
                </span>
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </div>
              </div>
              <div className="mt-2 sm:mt-3">
                <div className="flex items-baseline gap-1.5 flex-wrap">
                  <span className="text-xl sm:text-3xl font-extrabold text-emerald-700 dark:text-emerald-400 font-mono tabular-nums">
                    {data?.accuracyMetrics?.firstTryAccuracyPct || 0}%
                  </span>
                </div>
                <div className="text-[10.5px] sm:text-[11px] text-muted mt-1 truncate">
                  {data?.accuracyMetrics?.firstTrySolves || 0} of{' '}
                  {data?.accuracyMetrics?.totalAttempted || 0} clean
                </div>
              </div>
            </div>

            {/* Logged Practice Time */}
            <div className="p-3.5 sm:p-5 rounded-2xl specular-card flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider truncate">
                  Focus Time
                </span>
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-sky-500/10 text-sky-700 dark:text-sky-400 flex items-center justify-center shrink-0">
                  <Cpu className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </div>
              </div>
              <div className="mt-2 sm:mt-3">
                <div className="flex items-baseline gap-1 flex-wrap">
                  <span className="text-xl sm:text-3xl font-extrabold text-text font-mono tabular-nums">
                    {data?.timeStats?.totalHours || '0.0'}h
                  </span>
                  <span className="text-[11px] text-text-secondary">logged</span>
                </div>
                <div className="text-[10.5px] sm:text-[11px] text-muted mt-1 truncate">
                  {data?.timeStats?.totalMinutes || 0} mins total
                </div>
              </div>
            </div>

            {/* Streak & Best */}
            <div className="p-3.5 sm:p-5 rounded-2xl specular-card flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider truncate">
                  Streak
                </span>
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-amber-500/10 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Flame className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </div>
              </div>
              <div className="mt-2 sm:mt-3">
                <div className="flex items-baseline gap-1 flex-wrap">
                  <span className="text-xl sm:text-3xl font-extrabold text-accent font-mono tabular-nums">
                    {data?.rhythmMetrics?.currentStreak || 0}d
                  </span>
                  <span className="text-[11px] text-text-secondary">active</span>
                </div>
                <div className="text-[10.5px] sm:text-[11px] text-muted mt-1 truncate">
                  Best: {data?.rhythmMetrics?.longestStreak || 0}d · Peak{' '}
                  {data?.rhythmMetrics?.peakProductivityDay || '—'}
                </div>
              </div>
            </div>
          </div>

          {/* 2. GEMINI AI STUDY COACH */}
          <AiCoachCard
            insights={aiInsights}
            loading={aiLoading}
            error={aiError}
            onRefresh={() => loadAi(scope, true)}
          />

          {/* 3. CORE INSIGHTS ROW A: Weekly Progress Trend + Difficulty & Approach Quality */}
          <div data-gsap-section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Scoped Weekly Practice Trend */}
            <div className="p-5 sm:p-6 rounded-2xl specular-card space-y-4 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-text">
                    Weekly Practice Trend
                  </h3>
                  <p className="text-xs text-text-secondary">
                    Solved vs total attempts per week in this window.
                  </p>
                </div>
                <TrendingUp className="w-4 h-4 text-accent shrink-0" />
              </div>

              {weeklyTrend.length > 0 ? (
                <div className="h-56 sm:h-60 w-full min-w-0 pt-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={weeklyTrend} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                      <defs>
                        <linearGradient id="analyticsSolvedFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.28} />
                          <stop offset="95%" stopColor="var(--accent)" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
                      <XAxis
                        dataKey="weekStart"
                        tickFormatter={formatWeeklyDate}
                        tick={{ fontSize: 10, fill: 'var(--muted)' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 10, fill: 'var(--muted)' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip content={<TrendTooltip />} />
                      <Area
                        type="monotone"
                        dataKey="attempts"
                        stroke="var(--text-secondary)"
                        strokeWidth={1.75}
                        strokeDasharray="4 3"
                        fill="transparent"
                        dot={false}
                      />
                      <Area
                        type="monotone"
                        dataKey="solved"
                        stroke="var(--accent)"
                        strokeWidth={2.5}
                        fill="url(#analyticsSolvedFill)"
                        dot={{ r: 3, fill: 'var(--accent)', strokeWidth: 0 }}
                        activeDot={{ r: 5 }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-52 rounded-xl bg-surface-2/40 border border-dashed border-line flex items-center justify-center text-xs text-muted text-center px-4">
                  Log practice sessions in this time window to see your weekly trajectory.
                </div>
              )}

              <div className="flex items-center justify-between text-[11px] font-mono text-text-secondary pt-1 border-t border-line/60">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-0.5 bg-accent inline-block rounded" />
                  <span>Solved</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-0.5 border-t border-dashed border-text-secondary inline-block" />
                  <span>Total Attempts</span>
                </span>
              </div>
            </div>

            {/* Difficulty & Solution Approach Card */}
            <ApproachDifficultyCard
              difficultyBreakdown={data?.difficultyBreakdown}
              timeByDifficulty={data?.timeStats?.timeByDifficulty}
              approachBreakdown={data?.approachBreakdown}
            />
          </div>

          {/* 4. CORE INSIGHTS ROW B: Outcome Breakdown & Practice Habits */}
          <div data-gsap-section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Attempt Breakdown & Recall Stability */}
            <div className="p-5 sm:p-6 rounded-2xl specular-card space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-text">
                    Solve Outcomes & Recall
                  </h3>
                  <p className="text-xs text-text-secondary">
                    How often problems pass on the 1st try vs after revisiting.
                  </p>
                </div>
                <RotateCw className="w-4 h-4 text-muted" />
              </div>

              <div className="grid grid-cols-3 gap-2 sm:gap-3 pt-1">
                <div className="p-2.5 sm:p-3 rounded-xl bg-surface-2 border border-line text-center">
                  <div className="text-lg sm:text-xl font-bold font-mono text-emerald-700 dark:text-emerald-400">
                    {data?.accuracyMetrics?.firstTrySolves || 0}
                  </div>
                  <div className="text-[10px] text-text-secondary mt-0.5 leading-tight">1st-Try Solved</div>
                  <div className="text-[9px] text-muted mt-0.5">clean pass</div>
                </div>

                <div className="p-2.5 sm:p-3 rounded-xl bg-surface-2 border border-line text-center">
                  <div className="text-lg sm:text-xl font-bold font-mono text-amber-700 dark:text-amber-400">
                    {data?.accuracyMetrics?.multiAttemptSolves || 0}
                  </div>
                  <div className="text-[10px] text-text-secondary mt-0.5 leading-tight">Retry Solved</div>
                  <div className="text-[9px] text-muted mt-0.5">2+ passes</div>
                </div>

                <div className="p-2.5 sm:p-3 rounded-xl bg-surface-2 border border-line text-center">
                  <div className="text-lg sm:text-xl font-bold font-mono text-rose-700 dark:text-rose-400">
                    {data?.accuracyMetrics?.strugglingSolves || 0}
                  </div>
                  <div className="text-[10px] text-text-secondary mt-0.5 leading-tight">Still Pending</div>
                  <div className="text-[9px] text-muted mt-0.5">needs solve</div>
                </div>
              </div>

              <div className="space-y-1.5 pt-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-text">Repeat Review Success Rate</span>
                  <span className="font-mono font-bold text-accent">
                    {data?.accuracyMetrics?.retentionRatePct != null
                      ? `${data.accuracyMetrics.retentionRatePct}%`
                      : '—'}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-surface-2 overflow-hidden border border-line/40">
                  <div
                    data-gsap-bar-x
                    className="h-full bg-accent rounded-full transition-all duration-500"
                    style={{ width: `${data?.accuracyMetrics?.retentionRatePct ?? 0}%` }}
                  />
                </div>
                <p className="text-[11px] text-muted leading-relaxed">
                  Share of follow-up review attempts that ended cleanly without needing full hints.
                </p>
              </div>
            </div>

            {/* Compact Habits Switcher: Weekly Days vs Platforms */}
            <div className="p-5 sm:p-6 rounded-2xl specular-card space-y-4 flex flex-col justify-between">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-text">
                    {habitTab === 'days' ? 'Activity by Day of Week' : 'Platform Mix'}
                  </h3>
                  <p className="text-xs text-text-secondary">
                    {habitTab === 'days'
                      ? 'Which days you log the highest practice volume.'
                      : 'Sources of problems practiced in this window.'}
                  </p>
                </div>

                <div
                  role="group"
                  aria-label="Practice habits view"
                  className="inline-flex items-center p-0.5 rounded-xl bg-surface-2 border border-line shrink-0"
                >
                  <button
                    type="button"
                    aria-pressed={habitTab === 'days'}
                    onClick={() => setHabitTab('days')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer ${
                      habitTab === 'days'
                        ? 'bg-surface text-text font-semibold shadow-xs border border-line/80'
                        : 'text-text-secondary hover:text-text'
                    }`}
                  >
                    Weekly Days
                  </button>
                  <button
                    type="button"
                    aria-pressed={habitTab === 'platforms'}
                    onClick={() => setHabitTab('platforms')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer ${
                      habitTab === 'platforms'
                        ? 'bg-surface text-text font-semibold shadow-xs border border-line/80'
                        : 'text-text-secondary hover:text-text'
                    }`}
                  >
                    Platforms
                  </button>
                </div>
              </div>

              {habitTab === 'days' ? (
                <div className="space-y-3">
                  <div
                    role="img"
                    aria-label="Weekly practice attempt count distribution across Sunday to Saturday"
                    className="grid grid-cols-7 gap-2 pt-3 items-end h-36"
                  >
                    {data?.rhythmMetrics?.dayOfWeekActivity?.map((dayItem) => {
                      const peakDay = data?.rhythmMetrics?.peakProductivityDay;
                      const heightPct =
                        dayItem.count > 0
                          ? Math.min(100, Math.round((dayItem.count / maxRhythmCount) * 85) + 12)
                          : 0;
                      const isPeak =
                        Boolean(peakDay) &&
                        dayItem.count > 0 &&
                        dayItem.day.toLowerCase().startsWith(peakDay.slice(0, 3).toLowerCase());

                      return (
                        <div key={dayItem.day} className="flex flex-col items-center gap-1.5 h-full justify-end group">
                          <div className="text-[10px] font-mono text-muted group-hover:text-text transition-colors tabular-nums">
                            {dayItem.count}
                          </div>
                          <div className="w-full max-w-[30px] bg-surface-2 rounded-t-lg overflow-hidden flex flex-col justify-end h-24 border-t border-x border-line">
                            <div
                              data-gsap-bar-y
                              className={`w-full rounded-t-lg transition-all duration-500 ${
                                isPeak
                                  ? 'bg-accent'
                                  : 'bg-zinc-400/75 dark:bg-zinc-600/80 group-hover:bg-accent/60'
                              }`}
                              style={{ height: `${heightPct}%` }}
                            />
                          </div>
                          <span
                            className={`text-[10px] font-semibold ${
                              isPeak ? 'text-accent' : 'text-text-secondary'
                            }`}
                          >
                            {dayItem.day}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-muted pt-1 border-t border-line/60">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-muted" />
                      <span>
                        Weekdays: <strong className="text-text font-mono">{data?.rhythmMetrics?.weekdayCount || 0}</strong> · Weekends:{' '}
                        <strong className="text-text font-mono">{data?.rhythmMetrics?.weekendCount || 0}</strong>
                      </span>
                    </span>
                    {data?.rhythmMetrics?.peakProductivityDay && (
                      <span className="font-semibold text-accent">
                        Peak: {data.rhythmMetrics.peakProductivityDay}
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-3 pt-1">
                  {data?.platformDistribution && data.platformDistribution.length > 0 ? (
                    data.platformDistribution.map((item) => (
                      <div key={item.platform} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-text">{item.platform}</span>
                          <span className="font-mono text-text-secondary tabular-nums">
                            {item.count} ({item.percentage}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-surface-2 overflow-hidden border border-line/40">
                          <div
                            className={`h-full ${
                              PLATFORM_BAR_COLORS[item.platform] || PLATFORM_BAR_COLORS.Other
                            } rounded-full transition-all duration-500`}
                            style={{ width: `${Math.max(4, item.percentage)}%` }}
                          />
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-muted py-8 text-center">
                      No platform activity in this window yet.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* 5. INTERACTIVE TOPIC BREAKDOWN */}
          <TopicMasteryTable topics={data?.topicMastery} />
        </>
      )}
    </div>
  );
}
