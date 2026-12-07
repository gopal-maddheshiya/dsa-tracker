import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  ArrowRight,
  RotateCw,
  CheckCircle2,
  Sparkles,
  Share2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import {
  getSummary,
  getTopics,
  getTrend,
  getHeatmap,
  getRevisionQueue,
  getAdvanced,
} from '../api/analytics.api.js';
import problemsApi from '../api/problems.api.js';
import { toUtcDateString } from '../lib/analyticsUtils.js';
import { getRevisionTimingState } from '../lib/revisionUtils.js';
import DailyFocusCard from '../components/analytics/DailyFocusCard.jsx';
import TelemetryMatrix from '../components/analytics/TelemetryMatrix.jsx';
import TrendChart from '../components/analytics/TrendChart.jsx';
import DifficultyChart from '../components/analytics/DifficultyChart.jsx';
import TopicWeaknessChart from '../components/analytics/TopicWeaknessChart.jsx';
import HeatmapGrid, { computeCurrentStreak } from '../components/analytics/HeatmapGrid.jsx';
import RevisionQueuePreview from '../components/analytics/RevisionQueuePreview.jsx';
import ProblemFormModal from '../components/problems/ProblemFormModal.jsx';
import AttemptFormModal from '../components/problems/AttemptFormModal.jsx';
import ShareProgressModal from '../components/common/ShareProgressModal.jsx';
import { animateStaggerReveal } from '../lib/motion.js';

/**
 * DashboardPage: Signature Studio Cockpit for DSA preparation.
 * Combines Hero Daily Mission (Daily Goal ring + Priority #1 launcher),
 * Unified Telemetry Matrix with SVG sparklines, and streamlined analytics cards.
 */
export default function DashboardPage() {
  const { user } = useAuth();
  const { refreshNotifications } = useNotifications();

  const [summaryState, setSummaryState] = useState({ data: null, loading: true, error: null });
  const [topicsState, setTopicsState] = useState({ data: [], loading: true, error: null });
  const [trendState, setTrendState] = useState({ data: [], attemptData: [], loading: true, error: null });
  const [heatmapState, setHeatmapState] = useState({ data: [], loading: true, error: null });
  const [revisionState, setRevisionState] = useState({ data: [], loading: true, error: null });
  const [advancedData, setAdvancedData] = useState(null);
  const [dayAnchorTick, setDayAnchorTick] = useState(0);

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isAddProblemOpen, setIsAddProblemOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [quickLogItem, setQuickLogItem] = useState(null);
  const [actionToast, setActionToast] = useState(null);

  const isMountedRef = useRef(true);
  const isBusyRef = useRef(false);
  const hasSyncedProfilesRef = useRef(false);
  const toastTimerRef = useRef(null);
  const dashboardRef = useRef(null);

  useEffect(() => {
    return animateStaggerReveal(dashboardRef.current, '[data-gsap-band]', {
      y: 12,
      duration: 0.34,
      stagger: 0.055,
    });
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((message) => {
    if (!isMountedRef.current) return;
    setActionToast(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      if (isMountedRef.current) setActionToast(null);
    }, 3500);
  }, []);

  const fetchSummaryData = useCallback(async () => {
    if (isMountedRef.current) setSummaryState((p) => ({ ...p, loading: true, error: null }));
    try {
      const res = await getSummary();
      if (isMountedRef.current) setSummaryState({ data: res.data || null, loading: false, error: null });
    } catch (err) {
      if (isMountedRef.current) setSummaryState((p) => ({ ...p, loading: false, error: err }));
    }
  }, []);

  const fetchTopicsData = useCallback(async () => {
    if (isMountedRef.current) setTopicsState((p) => ({ ...p, loading: true, error: null }));
    try {
      const res = await getTopics();
      if (isMountedRef.current) setTopicsState({ data: res.data?.topics || [], loading: false, error: null });
    } catch (err) {
      if (isMountedRef.current) setTopicsState((p) => ({ ...p, loading: false, error: err }));
    }
  }, []);

  const fetchTrendData = useCallback(async () => {
    if (isMountedRef.current) setTrendState((p) => ({ ...p, loading: true, error: null }));
    try {
      const res = await getTrend();
      if (isMountedRef.current) {
        setTrendState({
          data: res.data?.trend || [],
          attemptData: res.data?.attemptTrend || res.data?.trend || [],
          loading: false,
          error: null,
        });
      }
    } catch (err) {
      if (isMountedRef.current) setTrendState((p) => ({ ...p, loading: false, error: err }));
    }
  }, []);

  const fetchHeatmapData = useCallback(async () => {
    if (isMountedRef.current) setHeatmapState((p) => ({ ...p, loading: true, error: null }));
    try {
      const res = await getHeatmap();
      if (isMountedRef.current) setHeatmapState({ data: res.data?.heatmap || [], loading: false, error: null });
    } catch (err) {
      if (isMountedRef.current) setHeatmapState((p) => ({ ...p, loading: false, error: err }));
    }
  }, []);

  const fetchRevisionData = useCallback(async () => {
    if (isMountedRef.current) setRevisionState((p) => ({ ...p, loading: true, error: null }));
    try {
      const res = await getRevisionQueue();
      if (isMountedRef.current) setRevisionState({ data: res.data?.queue || [], loading: false, error: null });
    } catch (err) {
      if (isMountedRef.current) setRevisionState((p) => ({ ...p, loading: false, error: err }));
    }
  }, []);

  const fetchAdvancedData = useCallback(async () => {
    try {
      const res = await getAdvanced({ scope: 'all' });
      if (isMountedRef.current) {
        setAdvancedData(res?.data || null);
      }
    } catch {
      if (isMountedRef.current) {
        setAdvancedData(null);
      }
    }
  }, []);

  const loadDashboard = useCallback(async ({ force = false } = {}) => {
    if (isBusyRef.current && !force) return;
    isBusyRef.current = true;
    if (isMountedRef.current) {
      setIsRefreshing(true);
      setDayAnchorTick((t) => t + 1);
    }

    try {
      await Promise.allSettled([
        fetchSummaryData(),
        fetchTopicsData(),
        fetchTrendData(),
        fetchHeatmapData(),
        fetchRevisionData(),
        fetchAdvancedData(),
      ]);
    } finally {
      isBusyRef.current = false;
      if (isMountedRef.current) setIsRefreshing(false);
    }
  }, [
    fetchSummaryData,
    fetchTopicsData,
    fetchTrendData,
    fetchHeatmapData,
    fetchRevisionData,
    fetchAdvancedData,
  ]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Background auto-sync for newly solved LeetCode & Codeforces problems (post-connection only)
  useEffect(() => {
    if (hasSyncedProfilesRef.current) return;
    if (!user?.leetcodeHandle && !user?.codeforcesHandle) return;
    hasSyncedProfilesRef.current = true;

    let active = true;
    problemsApi
      .syncProfiles()
      .then((res) => {
        if (!active || !isMountedRef.current) return;
        const added = res?.data?.syncedAttemptsCount || 0;
        if (added > 0) {
          showToast(`Auto-logged ${added} new ${added === 1 ? 'solve' : 'solves'} from connected profiles`);
          loadDashboard({ force: true });
          refreshNotifications?.();
        }
      })
      .catch(() => {
        // Silent fallback: background sync never blocks dashboard rendering
      });

    return () => {
      active = false;
    };
  }, [user?.leetcodeHandle, user?.codeforcesHandle, loadDashboard, refreshNotifications, showToast]);

  // Inline problem creation from Dashboard header/mission card
  const handleCreateProblem = async (problemData) => {
    await problemsApi.createProblem(problemData);
    showToast(`Added "${problemData.title}" to your collection`);
    await Promise.allSettled([loadDashboard({ force: true }), refreshNotifications?.()]);
  };

  // Inline practice attempt logging from Hero Mission or Revision Queue
  const handleQuickLogSubmit = async (attemptData) => {
    if (!quickLogItem) return;
    const problemTitle = quickLogItem.title;
    await problemsApi.createAttempt(quickLogItem.id, attemptData);
    showToast(`Logged practice for "${problemTitle}"`);
    await Promise.allSettled([loadDashboard({ force: true }), refreshNotifications?.()]);
  };

  const summary = summaryState.data;
  const totalProblems = summary?.totalProblems ?? 0;
  const totalSolved = summary?.totalSolved ?? 0;
  const totalAttempted = summary?.totalAttempted ?? 0;

  const successRateNum =
    totalAttempted > 0
      ? (totalSolved / totalAttempted) * 100
      : 0;
  const successRate = successRateNum.toFixed(1);

  const diffMixSubtext = useMemo(() => {
    const breakdown = summary?.difficultyBreakdown;
    if (!Array.isArray(breakdown) || totalProblems === 0) return 'No problems yet';
    const counts = { easy: 0, medium: 0, hard: 0 };
    breakdown.forEach((b) => {
      const key = (b.difficulty || '').toLowerCase();
      if (counts[key] !== undefined) counts[key] = Number(b.count) || 0;
    });
    return `${counts.easy}E · ${counts.medium}M · ${counts.hard}H`;
  }, [summary?.difficultyBreakdown, totalProblems]);

  // Live Today Count, Current Streak, and 7-Day Attempts from Heatmap
  const { currentStreak, recent7Attempts, todayAttempts } = useMemo(() => {
    const now = new Date();
    const localToday = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
    const todayKey = toUtcDateString(localToday);
    const streak = computeCurrentStreak(heatmapState.data, localToday);

    const recentDateKeys = new Set();
    for (let i = 0; i < 7; i++) {
      const d = new Date(localToday);
      d.setUTCDate(d.getUTCDate() - i);
      recentDateKeys.add(toUtcDateString(d));
    }

    let todayCount = 0;
    const weeklySum = (heatmapState.data || []).reduce((acc, item) => {
      if (item?.date === todayKey) {
        todayCount += Number(item.count) || 0;
      }
      if (item?.date && recentDateKeys.has(item.date)) {
        return acc + (Number(item.count) || 0);
      }
      return acc;
    }, 0);

    return { currentStreak: streak, recent7Attempts: weeklySum, todayAttempts: todayCount };
  }, [heatmapState.data, dayAnchorTick]);

  const queueItems = revisionState.data || [];
  const topRevisionItem = queueItems.length > 0 ? queueItems[0] : null;
  const dueReviewCount = useMemo(() => {
    return queueItems.filter((item) => {
      const timing = getRevisionTimingState(item?.daysSinceLastAttempt, item?.intervalDays);
      return timing.state === 'due' || timing.state === 'overdue';
    }).length;
  }, [queueItems]);

  const currentHour = new Date().getHours();
  const timeGreeting =
    currentHour < 12
      ? 'Good morning'
      : currentHour < 17
        ? 'Good afternoon'
        : 'Good evening';
  const firstName = user?.name ? user.name.split(' ')[0] : 'Developer';

  const contextSubtitle = [user?.targetRole, user?.preferredLanguage ? `${user.preferredLanguage} Track` : null]
    .filter(Boolean)
    .join(' · ');

  return (
    <div ref={dashboardRef} className="space-y-5 sm:space-y-6 pb-10">
      {/* Live Feedback Toast Banner */}
      {actionToast && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-medium shadow-xs"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{actionToast}</span>
        </div>
      )}

      {/* ==============================================================
          BAND 1: CLEAN EDITORIAL STUDIO HEADER
          ============================================================== */}
      <div data-gsap-band className="flex flex-col md:flex-row md:items-center justify-between gap-3.5">
        <div>
          <h1 className="text-xl sm:text-2xl lg:text-[28px] font-bold tracking-tight text-text leading-tight">
            {timeGreeting}, {firstName}
          </h1>
          <p className="text-xs sm:text-[13px] text-text-secondary mt-0.5 font-normal">
            {contextSubtitle || 'Algorithmic practice overview & Leitner spaced repetition schedule'}
          </p>
        </div>

        {/* Tactile Action Controls */}
        <div className="flex items-center gap-2 sm:gap-2.5 w-full md:w-auto shrink-0">
          <button
            type="button"
            onClick={() => setIsAddProblemOpen(true)}
            className="flex-1 md:flex-initial h-10 sm:h-9 inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-xl transition-all duration-200 active:scale-[0.98] btn-spring shadow-xs whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5] shrink-0" />
            <span>Add Problem</span>
          </button>

          <Link
            to="/revision"
            className="h-10 sm:h-9 inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 text-xs font-medium text-text bg-surface-2 hover:bg-surface-hover border border-line rounded-xl transition-all duration-200 active:scale-[0.98] btn-spring shadow-subtle whitespace-nowrap shrink-0"
          >
            <span>Review Queue</span>
            {dueReviewCount > 0 && (
              <span className="font-mono text-[11px] font-bold text-amber-600 dark:text-amber-400">
                {dueReviewCount}
              </span>
            )}
            <ArrowRight className="w-3.5 h-3.5 text-muted shrink-0" />
          </Link>

          <button
            type="button"
            onClick={() => setIsShareOpen(true)}
            disabled={summaryState.loading}
            className="w-10 h-10 sm:w-9 sm:h-9 p-0 inline-flex items-center justify-center rounded-xl bg-surface-2 hover:bg-surface-hover border border-line text-text-secondary hover:text-text transition-all duration-200 active:scale-[0.98] btn-spring shadow-subtle disabled:opacity-55 shrink-0 cursor-pointer"
            title="Share progress card PNG"
            aria-label="Share progress card PNG"
          >
            <Share2 className="w-4 h-4 text-accent" />
          </button>

          <button
            type="button"
            onClick={loadDashboard}
            disabled={isRefreshing}
            className="w-10 h-10 sm:w-9 sm:h-9 p-0 inline-flex items-center justify-center rounded-xl bg-surface-2 hover:bg-surface-hover border border-line text-text-secondary hover:text-text transition-all duration-200 active:scale-[0.98] btn-spring shadow-subtle disabled:opacity-55 shrink-0 cursor-pointer"
            title="Refresh dashboard telemetry"
            aria-label="Refresh dashboard telemetry"
          >
            <RotateCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-accent' : ''}`} />
          </button>
        </div>
      </div>

      {/* Onboarding Hero Banner (First-Time Users) */}
      {!summaryState.loading && !summaryState.error && totalProblems === 0 && (
        <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-r from-accent/15 via-surface to-surface border border-accent/30 shadow-elevated">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-xl">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold text-accent">
                <Sparkles className="w-3.5 h-3.5" />
                <span>QUICK START</span>
              </div>
              <h2 className="text-base sm:text-lg font-bold text-text tracking-tight">
                Welcome to your DSA Practice Cockpit
              </h2>
              <p className="text-xs text-text-secondary leading-relaxed">
                Paste any LeetCode or GeeksforGeeks link to auto-fill Title, Difficulty, and Topics, then let spaced repetition schedule your reviews automatically.
              </p>
            </div>
            <div className="flex items-center gap-2.5 w-full md:w-auto shrink-0">
              <button
                type="button"
                onClick={() => setIsAddProblemOpen(true)}
                className="flex-1 md:flex-initial h-10 md:h-9 px-4 inline-flex items-center justify-center gap-1.5 text-xs font-semibold bg-accent hover:bg-accent-hover text-white rounded-xl shadow-xs transition-all active:scale-95 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add First Problem</span>
              </button>
              <Link
                to="/problems"
                className="flex-1 md:flex-initial h-10 md:h-9 px-3.5 inline-flex items-center justify-center gap-1 text-xs font-mono font-medium bg-surface-2 hover:bg-surface-hover text-text border border-line rounded-xl transition-all active:scale-95"
              >
                <span>Browse Repository</span>
                <ArrowRight className="w-3.5 h-3.5 text-muted" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* ==============================================================
          BAND 2: HERO DAILY MISSION + UNIFIED TELEMETRY MATRIX
          ============================================================== */}
      <section data-gsap-band aria-label="Daily Mission and Telemetry" className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-5 items-stretch">
        <div className="xl:col-span-7 flex flex-col">
          <DailyFocusCard
            dailyGoal={user?.dailyGoal || 2}
            todayAttempts={todayAttempts}
            streak={currentStreak}
            dueCount={dueReviewCount}
            topItem={topRevisionItem}
            totalProblems={totalProblems}
            loading={revisionState.loading || summaryState.loading || heatmapState.loading}
            error={revisionState.error || summaryState.error || heatmapState.error}
            onRetry={loadDashboard}
            onQuickLog={(item) => setQuickLogItem(item)}
            onAddProblem={() => setIsAddProblemOpen(true)}
          />
        </div>

        <div className="xl:col-span-5 flex flex-col">
          <TelemetryMatrix
            totalProblems={totalProblems}
            totalAttempted={totalAttempted}
            totalSolved={totalSolved}
            successRate={successRate}
            successRateNum={successRateNum}
            diffMixSubtext={diffMixSubtext}
            recent7Attempts={recent7Attempts}
            firstTryAccuracyPct={advancedData?.accuracyMetrics?.firstTryAccuracyPct ?? null}
            avgSolveTimeMinutes={advancedData?.timeStats?.avgSolveTimeMinutes ?? null}
            trendData={trendState.data}
            attemptTrendData={trendState.attemptData}
            loading={summaryState.loading}
            error={summaryState.error}
            onRetry={fetchSummaryData}
          />
        </div>
      </section>

      {/* ==============================================================
          BAND 3: SOLVE VELOCITY + STREAMLINED REVISION QUEUE
          ============================================================== */}
      <section data-gsap-band aria-label="Velocity and Revision Queue" className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-5 items-stretch">
        <div className="xl:col-span-7 flex flex-col">
          <TrendChart
            data={trendState.data}
            loading={trendState.loading}
            error={trendState.error}
            onRetry={fetchTrendData}
          />
        </div>

        <div className="xl:col-span-5 flex flex-col">
          <RevisionQueuePreview
            queue={queueItems}
            loading={revisionState.loading}
            error={revisionState.error}
            onRetry={fetchRevisionData}
            onQuickLog={(item) => setQuickLogItem(item)}
            skipFirst={true}
          />
        </div>
      </section>

      {/* ==============================================================
          BAND 4: PRACTICE CONSISTENCY HEATMAP + DIFFICULTY BREAKDOWN
          ============================================================== */}
      <section data-gsap-band aria-label="Consistency and Difficulty Distribution" className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
        <div className="lg:col-span-7 flex flex-col">
          <HeatmapGrid
            data={heatmapState.data}
            loading={heatmapState.loading}
            error={heatmapState.error}
            onRetry={fetchHeatmapData}
          />
        </div>

        <div className="lg:col-span-5 flex flex-col">
          <DifficultyChart
            breakdown={summary?.difficultyBreakdown}
            totalProblems={totalProblems}
            loading={summaryState.loading}
            error={summaryState.error}
            onRetry={fetchSummaryData}
          />
        </div>
      </section>

      {/* ==============================================================
          BAND 5: FULL-WIDTH TOPIC FOCUS RADAR (2-COLUMN RESPONSIVE)
          ============================================================== */}
      <section data-gsap-band aria-label="Topic Performance Radar">
        <TopicWeaknessChart
          topics={topicsState.data}
          loading={topicsState.loading}
          error={topicsState.error}
          onRetry={fetchTopicsData}
        />
      </section>

      {/* Inline Add Problem Modal */}
      <ProblemFormModal
        isOpen={isAddProblemOpen}
        onClose={() => setIsAddProblemOpen(false)}
        onSubmit={handleCreateProblem}
        title="Add Problem"
      />

      {/* Inline Quick Log Attempt Modal */}
      <AttemptFormModal
        isOpen={Boolean(quickLogItem)}
        onClose={() => setQuickLogItem(null)}
        onSubmit={handleQuickLogSubmit}
        problemTitle={quickLogItem?.title || 'Problem'}
      />

      {/* Shareable Progress Card PNG Modal */}
      <ShareProgressModal
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        cardStats={{
          name: user?.name || 'Developer',
          targetRole: user?.targetRole || '',
          preferredLanguage: user?.preferredLanguage || '',
          handles: [
            user?.leetcodeHandle ? { name: 'LeetCode', handle: user.leetcodeHandle } : null,
            user?.codeforcesHandle ? { name: 'Codeforces', handle: user.codeforcesHandle } : null,
            user?.gfgHandle ? { name: 'GeeksforGeeks', handle: user.gfgHandle } : null,
            user?.hackerrankHandle ? { name: 'HackerRank', handle: user.hackerrankHandle } : null,
            user?.githubHandle ? { name: 'GitHub', handle: user.githubHandle } : null,
          ].filter(Boolean),
          solvedCount: summary?.solvedProblemsCount ?? totalSolved,
          totalProblems,
          totalAttempted,
          streak: currentStreak,
          accuracy: successRateNum > 0 ? Math.round(successRateNum) : null,
          totalHours: advancedData?.timeStats?.totalHours || '0.0',
          difficultyMix: diffMixSubtext !== 'No problems yet' ? diffMixSubtext : '',
        }}
      />
    </div>
  );
}
