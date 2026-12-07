import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { RotateCw, BookOpen, CheckCircle2, AlertCircle, ArrowRight, Search, X, Tag, Filter, Clock, Timer } from 'lucide-react';
import { getRevisionQueue, getSummary, getHeatmap } from '../api/analytics.api.js';
import problemsApi from '../api/problems.api.js';
import { useNotifications } from '../context/NotificationContext';
import RevisionSummary from '../components/revision/RevisionSummary.jsx';
import RevisionCard from '../components/revision/RevisionCard.jsx';
import FocusTimerBar from '../components/revision/FocusTimerBar.jsx';
import AlgorithmExplainer from '../components/revision/AlgorithmExplainer.jsx';
import ScrollFadeRow from '../components/common/ScrollFadeRow.jsx';
import AttemptFormModal from '../components/problems/AttemptFormModal.jsx';
import ViewLogModal from '../components/problems/ViewLogModal.jsx';
import { animateStaggerReveal } from '../lib/motion.js';

/**
 * RevisionPage: Explainable spaced-repetition revision workspace.
 * Prioritizes problem review deterministically according to the Leitner algorithm.
 */
export default function RevisionPage() {
  const { refreshNotifications } = useNotifications();
  const [queue, setQueue] = useState([]);
  const [summaryData, setSummaryData] = useState(null);
  const [velocity, setVelocity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const isBusyRef = useRef(false);
  const queueLengthRef = useRef(0);
  isBusyRef.current = loading || isRefreshing;
  queueLengthRef.current = queue.length;

  // Fetch queue, summary, and heatmap data in parallel
  const loadRevisionData = useCallback(async (isManualRefresh = false, isSilentFocus = false) => {
    if (isManualRefresh) setIsRefreshing(true);
    else setLoading(true);
    if (!isSilentFocus) setError(null);

    try {
      const [queueRes, summaryRes, heatmapRes] = await Promise.allSettled([
        getRevisionQueue({ limit: 50 }),
        getSummary(),
        getHeatmap(),
      ]);

      if (queueRes.status === 'fulfilled') {
        setQueue(queueRes.value.data?.queue || []);
      } else {
        throw queueRes.reason;
      }

      if (summaryRes.status === 'fulfilled') {
        setSummaryData(summaryRes.value.data || null);
      }

      if (heatmapRes.status === 'fulfilled' && Array.isArray(heatmapRes.value.data?.heatmap)) {
        const heatmap = heatmapRes.value.data.heatmap;
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
        let cutoff;
        try {
          cutoff = new Intl.DateTimeFormat('en-CA', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
          }).format(sevenDaysAgo);
        } catch {
          cutoff = sevenDaysAgo.toISOString().slice(0, 10);
        }
        const recentAttempts = heatmap
          .filter((item) => item.date >= cutoff)
          .reduce((sum, item) => sum + (item.count || 0), 0);
        setVelocity(recentAttempts);
      }
    } catch (err) {
      if (!isSilentFocus || queueLengthRef.current === 0) {
        setError(err);
      }
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  // Mount load and window focus refresh (re-sync when returning from problem attempt logging)
  useEffect(() => {
    loadRevisionData();

    const handleFocus = () => {
      if (!isBusyRef.current) {
        loadRevisionData(true, true);
      }
    };

    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [loadRevisionData]);

  const queueListRef = useRef(null);
  const hasAnimatedQueueRef = useRef(false);

  useEffect(() => {
    if (loading || queue.length === 0 || hasAnimatedQueueRef.current || !queueListRef.current) return;
    hasAnimatedQueueRef.current = true;
    return animateStaggerReveal(queueListRef.current, '[data-gsap-rev-card]', {
      y: 12,
      duration: 0.3,
      stagger: 0.035,
    });
  }, [loading, queue.length]);
  const [attemptingProblem, setAttemptingProblem] = useState(null);
  const [editingAttemptData, setEditingAttemptData] = useState(null);
  const [timerDefaultMinutes, setTimerDefaultMinutes] = useState(null);
  const [viewingLogProblem, setViewingLogProblem] = useState(null);
  const [filterTopic, setFilterTopic] = useState('');
  const [filterUrgency, setFilterUrgency] = useState('all'); // 'all' | 'due' | 'overdue' | 'hard'
  const [searchQuery, setSearchQuery] = useState('');

  // Focus Session Timer State ("Drill Mode") with wall-clock offset so background tabs never drift
  const [focusProblem, setFocusProblem] = useState(null);
  const [focusElapsedSec, setFocusElapsedSec] = useState(0);
  const [focusRunning, setFocusRunning] = useState(false);
  const focusAccumSecRef = useRef(0);
  const focusResumeTimestampRef = useRef(null);

  useEffect(() => {
    if (!focusProblem || !focusRunning) {
      if (focusResumeTimestampRef.current !== null) {
        const delta = Math.max(0, Math.floor((Date.now() - focusResumeTimestampRef.current) / 1000));
        focusAccumSecRef.current += delta;
        focusResumeTimestampRef.current = null;
        setFocusElapsedSec(focusAccumSecRef.current);
      }
      return undefined;
    }

    focusResumeTimestampRef.current = Date.now();
    const id = setInterval(() => {
      if (focusResumeTimestampRef.current === null) return;
      const elapsed =
        focusAccumSecRef.current +
        Math.max(0, Math.floor((Date.now() - focusResumeTimestampRef.current) / 1000));
      setFocusElapsedSec(elapsed);
    }, 500);
    return () => clearInterval(id);
  }, [focusProblem, focusRunning]);

  const handleStartFocus = (problem) => {
    if (!problem) return;
    const isSameProblem = focusProblem?.id === problem.id;
    if (!isSameProblem) {
      focusAccumSecRef.current = 0;
      focusResumeTimestampRef.current = Date.now();
      setFocusProblem(problem);
      setFocusElapsedSec(0);
    }
    setFocusRunning(true);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleFinishFocus = (problem, minutes) => {
    setFocusRunning(false);
    setEditingAttemptData(null);
    setTimerDefaultMinutes(minutes);
    setAttemptingProblem(problem);
  };

  // Precompute topic counts and canonical queue ranks in single O(N) passes
  const topicCountsMap = useMemo(() => {
    const map = new Map();
    queue.forEach((item) => {
      if (Array.isArray(item.topics)) {
        item.topics.forEach((t) => map.set(t, (map.get(t) || 0) + 1));
      }
    });
    return map;
  }, [queue]);

  const queueRankMap = useMemo(() => {
    const map = new Map();
    queue.forEach((item, idx) => {
      if (item?.id) map.set(item.id, idx);
    });
    return map;
  }, [queue]);

  // Extract unique topics present in the current revision queue
  const availableTopics = useMemo(() => {
    return Array.from(topicCountsMap.keys()).sort();
  }, [topicCountsMap]);

  // Tab counts for urgency filters
  const urgencyCounts = useMemo(() => {
    return {
      all: queue.length,
      due: queue.filter((item) => item.daysSinceLastAttempt >= item.intervalDays).length,
      overdue: queue.filter((item) => item.daysSinceLastAttempt > item.intervalDays).length,
      hard: queue.filter((item) => item.difficulty === 'hard').length,
    };
  }, [queue]);

  // Client-side queue filtering
  const filteredQueue = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return queue.filter((item) => {
      if (query) {
        const matchesTitle = item.title?.toLowerCase().includes(query);
        const matchesTopic = Array.isArray(item.topics) && item.topics.some((t) => t.toLowerCase().includes(query));
        const matchesPlatform = item.platform?.toLowerCase().includes(query);
        if (!matchesTitle && !matchesTopic && !matchesPlatform) {
          return false;
        }
      }
      if (filterTopic && (!item.topics || !item.topics.includes(filterTopic))) {
        return false;
      }
      if (filterUrgency === 'due') {
        const isDue = item.daysSinceLastAttempt >= item.intervalDays;
        if (!isDue) return false;
      }
      if (filterUrgency === 'overdue') {
        const isOverdue = item.daysSinceLastAttempt > item.intervalDays;
        if (!isOverdue) return false;
      }
      if (filterUrgency === 'hard') {
        if (item.difficulty !== 'hard') return false;
      }
      return true;
    });
  }, [queue, filterTopic, filterUrgency, searchQuery]);

  const hasActiveFilters = Boolean(filterTopic || filterUrgency !== 'all' || searchQuery.trim());

  const clearAllFilters = () => {
    setFilterTopic('');
    setFilterUrgency('all');
    setSearchQuery('');
  };

  const handleQuickLogSubmit = async (attemptData) => {
    if (!attemptingProblem) return;
    if (editingAttemptData) {
      const attemptId = editingAttemptData.id || editingAttemptData._id;
      await problemsApi.updateAttempt(attemptingProblem.id, attemptId, attemptData);
    } else {
      await problemsApi.createAttempt(attemptingProblem.id, attemptData);
    }
    await loadRevisionData(true);
    refreshNotifications();
    setAttemptingProblem(null);
    setEditingAttemptData(null);
    setTimerDefaultMinutes(null);
    if (focusProblem && attemptData && attemptingProblem.id === focusProblem.id) {
      focusAccumSecRef.current = 0;
      focusResumeTimestampRef.current = null;
      setFocusProblem(null);
      setFocusElapsedSec(0);
      setFocusRunning(false);
    }
  };

  const isBrandNewUser =
    !loading && summaryData && summaryData.totalProblems === 0;
  const isQueueClear =
    !loading && !isBrandNewUser && queue.length === 0;

  return (
    <div className="max-w-7xl mx-auto space-y-5 sm:space-y-6 pb-24 sm:pb-12">
      {/* Unified Compact Page Header (Consistent with Problems section) */}
      <div className="space-y-1.5 sm:space-y-2 border-b border-line pb-4 sm:pb-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text truncate">
              Revision Queue
            </h1>
            {!loading && queue.length > 0 && (
              <span className="text-[11px] sm:text-xs font-mono font-medium text-muted bg-surface-2 px-2 sm:px-2.5 py-0.5 rounded-md border border-line whitespace-nowrap shrink-0">
                {filteredQueue.length === queue.length
                  ? queue.length
                  : `${filteredQueue.length}/${queue.length}`}
                <span className="hidden sm:inline"> in queue</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => loadRevisionData(true)}
              disabled={isRefreshing}
              title="Refresh revision queue"
              aria-label="Refresh revision queue"
              className="h-9 w-9 p-0 inline-flex items-center justify-center text-text-secondary hover:text-text bg-surface-2 hover:bg-surface-hover border border-line rounded-xl transition-all duration-150 active:scale-95 disabled:opacity-55 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent shadow-xs"
            >
              <RotateCw
                className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-accent' : ''}`}
              />
            </button>

            <Link
              to="/problems"
              className="h-9 inline-flex items-center gap-1.5 px-3 sm:px-3.5 text-xs font-medium text-text bg-surface-2 hover:bg-surface-hover border border-line rounded-xl transition-all duration-150 active:scale-95 shadow-xs whitespace-nowrap shrink-0"
            >
              <span className="sm:hidden">Problems</span>
              <span className="hidden sm:inline">All problems</span>
              <ArrowRight className="w-3.5 h-3.5 text-muted" />
            </Link>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-text-secondary">
          Problems prioritized for review by your Leitner spaced-repetition intervals.
        </p>
      </div>

      {/* Top Queue Metrics */}
      <RevisionSummary queue={queue} loading={loading} velocity={velocity} />

      {/* Transparent Algorithm Disclosure Panel */}
      <AlgorithmExplainer />

      {/* Active Focus Session Stopwatch */}
      {focusProblem && (
        <FocusTimerBar
          problem={focusProblem}
          elapsedSeconds={focusElapsedSec}
          isRunning={focusRunning}
          onTogglePause={() => setFocusRunning((r) => !r)}
          onReset={() => {
            focusAccumSecRef.current = 0;
            focusResumeTimestampRef.current = focusRunning ? Date.now() : null;
            setFocusElapsedSec(0);
          }}
          onFinish={handleFinishFocus}
          onCancel={() => {
            focusAccumSecRef.current = 0;
            focusResumeTimestampRef.current = null;
            setFocusProblem(null);
            setFocusElapsedSec(0);
            setFocusRunning(false);
          }}
        />
      )}

      {/* Primary Queue Section */}
      <div className="space-y-3 sm:space-y-4">
        {/* Sleek Queue Section Sub-Header */}
        <div className="flex items-center justify-between gap-2 pb-1">
          <h2 className="text-sm sm:text-base font-semibold tracking-tight text-text">
            Prioritized Queue
          </h2>
          <div className="flex items-center gap-2.5 shrink-0">
            {!loading && queue.length > 0 && !focusProblem && (
              <button
                type="button"
                onClick={() => handleStartFocus(filteredQueue[0] || queue[0])}
                className="h-7 px-2.5 rounded-lg bg-accent/15 hover:bg-accent/25 border border-accent/30 text-[11px] font-mono font-semibold text-accent inline-flex items-center gap-1 transition-colors cursor-pointer"
                title="Start Focus Timer on top priority problem"
              >
                <Timer className="w-3 h-3" />
                <span>Start Drill</span>
              </button>
            )}
            <span className="text-[11px] font-mono text-muted flex items-center gap-1.5 shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
              <span className="hidden sm:inline">Leitner Score Descending</span>
              <span className="sm:hidden">Score Desc</span>
            </span>
          </div>
        </div>

        {/* Filter & Search Control Panel */}
        {!loading && queue.length > 0 && (
          <div className="p-2.5 sm:p-4 rounded-xl sm:rounded-2xl specular-card space-y-2 sm:space-y-2.5 min-w-0 max-w-full overflow-hidden">
            {/* Row 1: Urgency Status Tabs + Search Input */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 sm:gap-2.5">
              {/* Urgency Tabs (Single-line horizontally scrollable with edge fade cues) */}
              <ScrollFadeRow className="min-w-0">
                <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto scrollbar-none overscroll-x-contain min-w-0 pb-0.5 md:pb-0">
                <button
                  type="button"
                  onClick={() => setFilterUrgency('all')}
                  className={`whitespace-nowrap shrink-0 h-8 px-3 rounded-lg text-xs font-mono font-medium transition-all active:scale-95 inline-flex items-center gap-1.5 ${filterUrgency === 'all'
                    ? 'bg-accent text-white shadow-xs'
                    : 'bg-surface-2 text-text-secondary hover:text-text hover:bg-surface-hover border border-line'
                    }`}
                >
                  <span>All</span>
                  <span className={`text-[10px] px-1 rounded ${filterUrgency === 'all' ? 'bg-black/20 text-white font-semibold' : 'text-muted'}`}>
                    {urgencyCounts.all}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setFilterUrgency(filterUrgency === 'due' ? 'all' : 'due')}
                  className={`whitespace-nowrap shrink-0 h-8 px-3 rounded-lg text-xs font-mono font-medium transition-all active:scale-95 inline-flex items-center gap-1.5 ${filterUrgency === 'due'
                    ? 'bg-amber-500 text-white shadow-xs'
                    : 'bg-surface-2 text-text-secondary hover:text-amber-600 dark:hover:text-amber-400 hover:bg-surface-hover border border-line'
                    }`}
                >
                  <Clock className="w-3 h-3 shrink-0" />
                  <span>Due now</span>
                  <span className={`text-[10px] px-1 rounded ${filterUrgency === 'due' ? 'bg-black/20 text-white font-semibold' : 'text-amber-700 dark:text-amber-400/90'}`}>
                    {urgencyCounts.due}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setFilterUrgency(filterUrgency === 'overdue' ? 'all' : 'overdue')}
                  className={`whitespace-nowrap shrink-0 h-8 px-3 rounded-lg text-xs font-mono font-medium transition-all active:scale-95 inline-flex items-center gap-1.5 ${filterUrgency === 'overdue'
                    ? 'bg-rose-500 text-white shadow-xs'
                    : 'bg-surface-2 text-text-secondary hover:text-rose-600 dark:hover:text-rose-400 hover:bg-surface-hover border border-line'
                    }`}
                >
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>Overdue</span>
                  <span className={`text-[10px] px-1 rounded ${filterUrgency === 'overdue' ? 'bg-black/20 text-white font-semibold' : 'text-rose-700 dark:text-rose-400/90'}`}>
                    {urgencyCounts.overdue}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setFilterUrgency(filterUrgency === 'hard' ? 'all' : 'hard')}
                  className={`whitespace-nowrap shrink-0 h-8 px-3 rounded-lg text-xs font-mono font-medium transition-all active:scale-95 inline-flex items-center gap-1.5 ${filterUrgency === 'hard'
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'bg-surface-2 text-text-secondary hover:text-purple-600 dark:hover:text-purple-400 hover:bg-surface-hover border border-line'
                    }`}
                >
                  <span>Hard</span>
                  <span className={`text-[10px] px-1 rounded ${filterUrgency === 'hard' ? 'bg-black/20 text-white font-semibold' : 'text-muted'}`}>
                    {urgencyCounts.hard}
                  </span>
                </button>
                </div>
              </ScrollFadeRow>

              {/* Problem Name & Topic Search Input */}
              <div className="relative flex-1 sm:min-w-[200px] md:max-w-xs">
                <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter queue by title or tag..."
                  aria-label="Filter queue by title or tag"
                  className="w-full h-9 sm:h-8 bg-surface-2 border border-line rounded-lg pl-8 pr-7 text-xs text-text placeholder-muted focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent transition-all"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    title="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-muted hover:text-text rounded"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Row 2: Dedicated Topic Filter Chips (Cleanly isolated so heights never clash) */}
            {availableTopics.length > 0 && (
              <ScrollFadeRow>
                <div className="pt-2 border-t border-line/60 flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                <span className="text-[10px] font-mono uppercase text-muted tracking-wider shrink-0 mr-1 flex items-center gap-1">
                  <Tag className="w-3 h-3 text-muted" /> Topics:
                </span>
                <button
                  type="button"
                  onClick={() => setFilterTopic('')}
                  className={`whitespace-nowrap shrink-0 h-6 px-2.5 rounded-full text-[11px] font-mono transition-all active:scale-95 inline-flex items-center gap-1 ${!filterTopic
                    ? 'bg-accent/15 text-accent border border-accent/30 font-semibold'
                    : 'bg-surface-2/70 text-text-secondary hover:text-text hover:bg-surface-2 border border-line'
                    }`}
                >
                  All Topics
                </button>
                {availableTopics.map((t) => {
                  const topicCount = topicCountsMap.get(t) || 0;
                  const isSelected = filterTopic === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setFilterTopic(isSelected ? '' : t)}
                      className={`whitespace-nowrap shrink-0 h-6 px-2.5 rounded-full text-[11px] font-mono transition-all active:scale-95 inline-flex items-center gap-1.5 ${isSelected
                        ? 'bg-accent text-white font-semibold shadow-xs'
                        : 'bg-surface-2/70 text-text-secondary hover:text-text hover:bg-surface-2 border border-line'
                        }`}
                    >
                      <span>{t}</span>
                      <span className={`text-[10px] ${isSelected ? 'text-white/80' : 'text-muted'}`}>
                        {topicCount}
                      </span>
                    </button>
                  );
                })}
                </div>
              </ScrollFadeRow>
            )}

            {/* Row 3: Active Filters Summary & Reset */}
            {hasActiveFilters && (
              <div className="pt-2 border-t border-line/60 flex flex-wrap items-center gap-2 text-xs">
                <span className="text-muted text-[11px] font-mono">Active filters:</span>
                {filterUrgency !== 'all' && (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-surface-2 border border-line text-[11px] font-mono text-text">
                    <span className="text-muted">Status:</span>
                    <span className="font-semibold capitalize">{filterUrgency}</span>
                    <button
                      type="button"
                      onClick={() => setFilterUrgency('all')}
                      className="text-muted hover:text-rose-600 dark:hover:text-rose-400 ml-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
                {filterTopic && (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-surface-2 border border-line text-[11px] font-mono text-text">
                    <span className="text-muted">Topic:</span>
                    <span className="font-semibold text-accent">{filterTopic}</span>
                    <button
                      type="button"
                      onClick={() => setFilterTopic('')}
                      className="text-muted hover:text-rose-600 dark:hover:text-rose-400 ml-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
                {searchQuery && (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-surface-2 border border-line text-[11px] font-mono text-text">
                    <span className="text-muted">Search:</span>
                    <span className="font-semibold">"{searchQuery}"</span>
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="text-muted hover:text-rose-600 dark:hover:text-rose-400 ml-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="text-[11px] font-mono text-accent hover:underline ml-1"
                >
                  Clear all filters
                </button>
              </div>
            )}
          </div>
        )}

        {/* Loading Skeletons */}
        {loading && (
          <div className="space-y-3">
            {[...Array(4)].map((_, i) => (
              <div
                key={i}
                className="p-4 sm:p-5 rounded-lg bg-surface border border-line shadow-xs animate-pulse space-y-3"
              >
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-6 bg-surface-2 rounded" />
                    <div className="h-4 bg-surface-2 rounded w-48 sm:w-64" />
                    <div className="h-4 bg-surface-2 rounded w-16" />
                  </div>
                  <div className="h-8 bg-surface-2 rounded w-20" />
                </div>
                <div className="flex items-center gap-3">
                  <div className="h-3 bg-surface-2/60 rounded w-20" />
                  <div className="h-3 bg-surface-2/60 rounded w-28" />
                  <div className="h-3 bg-surface-2/60 rounded w-24" />
                </div>
                <div className="h-8 bg-surface-2/40 rounded w-full" />
              </div>
            ))}
          </div>
        )}

        {/* Localized Error State */}
        {!loading && error && (
          <div className="p-8 rounded-2xl specular-card flex flex-col items-center justify-center text-center space-y-3">
            <div className="w-10 h-10 rounded-full bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-600 dark:text-rose-400">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-text">
                Unable to load revision queue
              </h3>
              <p className="text-xs text-muted mt-1 max-w-sm">
                {error.message || 'Unable to retrieve prioritized revision recommendations.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => loadRevisionData()}
              className="h-9 px-4 text-xs font-mono text-white bg-accent hover:bg-accent-hover rounded-md transition-all duration-200 active:scale-95 shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]"
            >
              Retry
            </button>
          </div>
        )}

        {/* Brand-New Account State */}
        {!loading && !error && isBrandNewUser && (
          <div className="p-10 rounded-2xl specular-card border-dashed flex flex-col items-center justify-center text-center space-y-3">
            <div className="w-10 h-10 rounded-full bg-surface-2 border border-line flex items-center justify-center text-accent">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-text">
                No revision queue yet
              </h3>
              <p className="text-xs text-muted mt-1 max-w-sm">
                Log practice attempts on problems to start building your spaced-repetition revision queue.
              </p>
            </div>
            <Link
              to="/problems"
              className="mt-2 h-9 inline-flex items-center gap-1.5 px-4 text-xs font-medium text-white bg-accent hover:bg-accent-hover rounded-md transition-all duration-200 active:scale-95 shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]"
            >
              <span>Go to Problems</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        {/* Caught-Up Queue State */}
        {!loading && !error && isQueueClear && (
          <div className="p-10 rounded-2xl specular-card flex flex-col items-center justify-center text-center space-y-3">
            <div className="w-10 h-10 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-text">
                You're all caught up
              </h3>
              <p className="text-xs text-muted mt-1 max-w-sm">
                There are no problems currently requiring revision. New items will surface automatically as problems reach their spaced-repetition intervals.
              </p>
            </div>
            <Link
              to="/problems"
              className="mt-2 h-9 inline-flex items-center gap-1.5 px-4 text-xs font-medium text-text-secondary hover:text-text bg-surface-2 hover:bg-surface-hover border border-line rounded-md transition-all duration-150 active:scale-95 shadow-xs"
            >
              <span>Practice problems</span>
              <ArrowRight className="w-3.5 h-3.5 text-muted" />
            </Link>
          </div>
        )}

        {/* Ranked Revision Queue List */}
        {!loading && !error && queue.length > 0 && (
          <div ref={queueListRef} className="space-y-3">
            {filteredQueue.length > 0 ? (
              filteredQueue.map((item, index) => (
                <div key={item.id || index} data-gsap-rev-card>
                  <RevisionCard
                    item={item}
                    index={queueRankMap.get(item.id) ?? index}
                    activeFocusId={focusProblem?.id || ''}
                    onStartFocus={handleStartFocus}
                    onQuickLog={(p) => {
                      setEditingAttemptData(null);
                      setTimerDefaultMinutes(null);
                      setAttemptingProblem(p);
                    }}
                    onViewLogs={(p) => setViewingLogProblem(p)}
                  />
                </div>
              ))
            ) : (
              <div className="p-10 rounded-2xl specular-card text-center space-y-3">
                <div className="w-10 h-10 rounded-full bg-surface-2 border border-line flex items-center justify-center text-muted mx-auto">
                  <Filter className="w-4 h-4 text-muted" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-text">No matching revision problems</h4>
                  <p className="text-xs text-muted max-w-sm mx-auto mt-1 leading-relaxed">
                    No problems match your current criteria {searchQuery ? `for "${searchQuery}"` : ''}. Try adjusting your filters or resetting to view the full queue.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="h-8 px-3.5 text-xs font-medium text-accent bg-accent/10 hover:bg-accent/20 border border-accent/25 rounded-lg transition-all active:scale-95 inline-flex items-center gap-1.5"
                >
                  <span>Clear all filters</span>
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Direct Quick Log Attempt Modal */}
      {attemptingProblem && (
        <AttemptFormModal
          isOpen={Boolean(attemptingProblem)}
          onClose={() => {
            setAttemptingProblem(null);
            setEditingAttemptData(null);
            setTimerDefaultMinutes(null);
          }}
          onSubmit={handleQuickLogSubmit}
          problemTitle={attemptingProblem.title}
          initialData={editingAttemptData}
          defaultMinutes={timerDefaultMinutes}
        />
      )}

      {/* View Solution Code & Logs Modal */}
      {viewingLogProblem && (
        <ViewLogModal
          isOpen={Boolean(viewingLogProblem)}
          onClose={() => setViewingLogProblem(null)}
          problem={viewingLogProblem}
          onEditAttempt={(problem, att) => {
            setViewingLogProblem(null);
            setEditingAttemptData(att);
            setAttemptingProblem(problem);
          }}
          onLogNewAttempt={(prob) => {
            setViewingLogProblem(null);
            setEditingAttemptData(null);
            setAttemptingProblem(prob);
          }}
        />
      )}
    </div>
  );
}
