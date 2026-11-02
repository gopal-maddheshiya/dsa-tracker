import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Plus, ArrowRight, RotateCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  getSummary,
  getTopics,
  getTrend,
  getHeatmap,
  getRevisionQueue,
} from '../api/analytics.api.js';
import StatCard from '../components/analytics/StatCard.jsx';
import TrendChart from '../components/analytics/TrendChart.jsx';
import DifficultyChart from '../components/analytics/DifficultyChart.jsx';
import TopicWeaknessChart from '../components/analytics/TopicWeaknessChart.jsx';
import HeatmapGrid from '../components/analytics/HeatmapGrid.jsx';
import RevisionQueuePreview from '../components/analytics/RevisionQueuePreview.jsx';

/**
 * DashboardPage: Central productivity cockpit for DSA preparation.
 * 100% dynamically wired to real backend endpoints and user data:
 * - Real user greeting from Auth Context
 * - Real KPI numbers from /api/analytics/summary
 * - Real solve trend over 12 weeks from /api/analytics/trend
 * - Real problem distribution across tiers
 * - Real topic performance with clickable filters
 * - Real 84-day daily consistency heatmap
 * - Real Leitner revision queue candidates linking directly to problem detail views
 */
export default function DashboardPage() {
  const { user } = useAuth();

  // Independent section states to guarantee resilient loading
  const [summaryState, setSummaryState] = useState({
    data: null,
    loading: true,
    error: null,
  });

  const [topicsState, setTopicsState] = useState({
    data: [],
    loading: true,
    error: null,
  });

  const [trendState, setTrendState] = useState({
    data: [],
    loading: true,
    error: null,
  });

  const [heatmapState, setHeatmapState] = useState({
    data: [],
    loading: true,
    error: null,
  });

  const [revisionState, setRevisionState] = useState({
    data: [],
    loading: true,
    error: null,
  });

  const [isRefreshing, setIsRefreshing] = useState(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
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
      if (isMountedRef.current) setTrendState({ data: res.data?.trend || [], loading: false, error: null });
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

  const loadDashboard = useCallback(async () => {
    if (isMountedRef.current) setIsRefreshing(true);
    await Promise.allSettled([
      fetchSummaryData(),
      fetchTopicsData(),
      fetchTrendData(),
      fetchHeatmapData(),
      fetchRevisionData(),
    ]);
    if (isMountedRef.current) setIsRefreshing(false);
  }, [
    fetchSummaryData,
    fetchTopicsData,
    fetchTrendData,
    fetchHeatmapData,
    fetchRevisionData,
  ]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const summary = summaryState.data;

  // Real calculations directly from backend statistics
  const totalProblems = summary?.totalProblems ?? 0;
  const totalSolved = summary?.totalSolved ?? 0;
  const totalAttempted = summary?.totalAttempted ?? 0;
  const inProgress = Math.max(0, totalAttempted - totalSolved);
  const notSolved = Math.max(0, totalProblems - totalSolved);

  const solvedPct = totalProblems > 0 ? Math.round((totalSolved / totalProblems) * 100) : 0;
  const inProgressPct = totalProblems > 0 ? Math.round((inProgress / totalProblems) * 100) : 0;
  const notSolvedPct = totalProblems > 0 ? Math.round((notSolved / totalProblems) * 100) : 0;

  const successRate =
    totalAttempted > 0
      ? ((totalSolved / totalAttempted) * 100).toFixed(1)
      : totalProblems > 0
        ? ((totalSolved / totalProblems) * 100).toFixed(1)
        : '0.0';

  // Time-aware greeting
  const currentHour = new Date().getHours();
  const timeGreeting =
    currentHour < 12
      ? 'Good morning'
      : currentHour < 17
        ? 'Good afternoon'
        : 'Good evening';
  const firstName = user?.name ? user.name.split(' ')[0] : 'Developer';

  return (
    <div className="space-y-4 sm:space-y-6 pb-12">
      {/* ==============================================================
          1. HEADER: Dynamic Greeting + Action Controls + Quote Card
          ============================================================== */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 sm:gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl lg:text-[28px] font-bold tracking-tight text-text flex items-center gap-2">
            <span className="bg-gradient-to-r from-text via-text to-text-secondary bg-clip-text text-transparent">{timeGreeting}, {firstName}!</span>
            <span role="img" aria-label="wave">
              👋
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-text-secondary mt-1">
            Keep solving. Consistency today builds confidence tomorrow.
          </p>
        </div>

        {/* Action Controls: Single Row on All Screen Sizes */}
        <div className="flex items-center gap-2 sm:gap-2.5 w-full sm:w-auto">
          {/* Primary Action: Add Problem */}
          <Link
            to="/problems?action=add"
            className="flex-1 sm:flex-initial h-10 sm:h-9 inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3.5 sm:px-4 text-xs font-semibold text-white bg-gradient-to-b from-accent to-accent-hover hover:brightness-110 rounded-xl transition-all duration-200 active:scale-[0.98] btn-spring shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_2px_12px_rgba(237,134,65,0.35)] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_4px_20px_rgba(237,134,65,0.5)] whitespace-nowrap"
          >
            <Plus className="w-4 h-4 stroke-[2.5] shrink-0" />
            <span>Add Problem</span>
          </Link>

          {/* Secondary Action: Review Due */}
          <Link
            to="/revision"
            className="h-10 sm:h-9 inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 text-xs font-medium text-text-secondary hover:text-text bg-surface hover:bg-surface-hover border border-line hover:border-line-hover rounded-xl transition-all duration-200 active:scale-[0.98] btn-spring shadow-subtle hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] whitespace-nowrap shrink-0"
          >
            <span>Review Due</span>
            <ArrowRight className="w-3.5 h-3.5 text-muted shrink-0" />
          </Link>

          {/* Refresh Action */}
          <button
            type="button"
            onClick={loadDashboard}
            disabled={isRefreshing}
            className="w-10 h-10 sm:w-9 sm:h-9 p-0 inline-flex items-center justify-center rounded-xl bg-surface hover:bg-surface-hover border border-line hover:border-line-hover text-text-secondary hover:text-text transition-all duration-200 active:scale-[0.98] btn-spring shadow-subtle hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] disabled:opacity-50 shrink-0 cursor-pointer"
            title="Refresh analytics data"
            aria-label="Refresh analytics data"
          >
            <RotateCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-accent' : ''}`} />
          </button>

          {/* Motivational Quote Box (Desktop XL only) */}
          <div className="hidden xl:flex items-center gap-2.5 h-9 px-3.5 rounded-xl bg-surface-2/70 border border-line/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] shrink-0">
            <div className="w-5 h-5 rounded-md bg-accent/15 text-accent flex items-center justify-center font-bold text-xs shrink-0">
              “
            </div>
            <p className="text-xs text-text-secondary font-medium whitespace-nowrap">
              “A little progress each day adds up to big results.”
            </p>
          </div>
        </div>
      </div>

      {/* Onboarding Hero Banner for First-Time Users */}
      {!summaryState.loading && totalProblems === 0 && (
        <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-r from-accent/15 via-surface to-surface border border-accent/30 shadow-elevated animate-in fade-in duration-300">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-xl">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-accent/20 text-accent border border-accent/30">
                <span>✨ Quick Start</span>
              </div>
              <h2 className="text-base sm:text-lg font-bold text-text tracking-tight">
                Welcome to your DSA Practice Cockpit
              </h2>
              <p className="text-xs text-text-secondary leading-relaxed">
                Add your first problem by pasting a link from LeetCode or GeeksforGeeks. Details like Title, Difficulty, and Topics will auto-fill instantly, and the Leitner spaced repetition engine will automatically prioritize your revision reviews!
              </p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <Link
                to="/problems?action=add"
                className="h-9 px-4 inline-flex items-center gap-1.5 text-xs font-semibold bg-accent hover:bg-accent-hover text-white rounded-xl shadow-xs transition-all active:scale-95"
              >
                <Plus className="w-4 h-4" />
                <span>Add First Problem</span>
              </Link>
              <Link
                to="/problems"
                className="h-9 px-3.5 inline-flex items-center gap-1 text-xs font-mono font-medium bg-surface-2 hover:bg-surface-hover text-text border border-line rounded-xl transition-all active:scale-95"
              >
                <span>Browse Repository</span>
                <ArrowRight className="w-3.5 h-3.5 text-muted" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* ==============================================================
          2. TOP 4 KPI CARDS: Tracked Problems, Practice Attempts, Solved Problems, Success Rate (Screen 1)
          ============================================================== */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 animate-stagger-1">
        {/* Card 1: Tracked Problems */}
        <StatCard
          label="Tracked Problems"
          value={totalProblems}
          subtext="In collection"
          badgeType="tracked"
          loading={summaryState.loading}
          error={summaryState.error}
          onRetry={fetchSummaryData}
        />

        {/* Card 2: Practice Attempts */}
        <StatCard
          label="Practice Attempts"
          value={totalAttempted}
          subtext="Total sessions"
          badgeType="attempts"
          loading={summaryState.loading}
          error={summaryState.error}
          onRetry={fetchSummaryData}
        />

        {/* Card 3: Solved Problems */}
        <StatCard
          label="Solved Problems"
          value={totalSolved}
          subtext="Successful solutions"
          badgeType="solved"
          loading={summaryState.loading}
          error={summaryState.error}
          onRetry={fetchSummaryData}
        />

        {/* Card 4: Success Rate */}
        <StatCard
          label="Success Rate"
          value={`${successRate}%`}
          subtext="Overall accuracy"
          badgeType="success"
          loading={summaryState.loading}
          error={summaryState.error}
          onRetry={fetchSummaryData}
        />
      </div>

      {/* ==============================================================
          3. MIDDLE ROW: Solving Progress (60%) + Problems by Difficulty (40%)
          ============================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 animate-stagger-2">
        <div className="lg:col-span-7 xl:col-span-7">
          <TrendChart
            data={trendState.data}
            loading={trendState.loading}
            error={trendState.error}
            onRetry={fetchTrendData}
          />
        </div>

        <div className="lg:col-span-5 xl:col-span-5">
          <DifficultyChart
            breakdown={summary?.difficultyBreakdown}
            totalProblems={totalProblems}
            loading={summaryState.loading}
            error={summaryState.error}
            onRetry={fetchSummaryData}
          />
        </div>
      </div>

      {/* ==============================================================
          4. BOTTOM ROW: Topic-wise Performance (50%) + Daily Consistency & Revision Queue (50%)
          ============================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch animate-stagger-3">
        {/* Topic-wise Performance */}
        <div className="lg:col-span-6 xl:col-span-6 flex flex-col">
          <TopicWeaknessChart
            topics={topicsState.data}
            loading={topicsState.loading}
            error={topicsState.error}
            onRetry={fetchTopicsData}
          />
        </div>

        {/* Right Stack: Daily Consistency + Revision Queue */}
        <div className="lg:col-span-6 xl:col-span-6 flex flex-col justify-between gap-5">
          <HeatmapGrid
            data={heatmapState.data}
            loading={heatmapState.loading}
            error={heatmapState.error}
            onRetry={fetchHeatmapData}
          />

          <RevisionQueuePreview
            queue={revisionState.data}
            loading={revisionState.loading}
            error={revisionState.error}
            onRetry={fetchRevisionData}
          />
        </div>
      </div>
    </div>
  );
}
