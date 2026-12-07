import React, { useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { Flame, Clock, Plus, ArrowUpRight, CheckCircle2, Sparkles } from 'lucide-react';
import SpotlightCard from '../common/SpotlightCard.jsx';
import { getRevisionTimingState } from '../../lib/revisionUtils.js';
import { prefersReducedMotion } from '../../lib/motion.js';

/**
 * Compute normalized circular daily goal ring metrics.
 */
export function computeDailyGoalProgress(todayAttempts = 0, dailyGoal = 2) {
  const safeGoal = Math.max(1, Number(dailyGoal) || 2);
  const safeToday = Math.max(0, Number(todayAttempts) || 0);
  const pct = Math.min(100, Math.round((safeToday / safeGoal) * 100));
  const remaining = Math.max(0, safeGoal - safeToday);
  const isComplete = safeToday >= safeGoal;
  return { safeGoal, safeToday, pct, remaining, isComplete };
}

function formatPriorityTiming(item) {
  const elapsed = item?.daysSinceLastAttempt || 0;
  const interval = item?.intervalDays || 3;
  const state = getRevisionTimingState(elapsed, interval);

  if (state.state === 'overdue') {
    const overdue = Math.max(1, Math.round(elapsed - interval));
    return { text: `${overdue}d overdue`, className: 'text-rose-600 dark:text-rose-400' };
  }
  if (state.state === 'due') {
    return { text: 'Due today', className: 'text-amber-600 dark:text-amber-400' };
  }
  const left = Math.max(1, Math.round(interval - elapsed));
  return {
    text: left <= 1 ? 'Due tomorrow' : `Due in ${left}d`,
    className: 'text-text-secondary',
  };
}

/**
 * DailyFocusCard: Hero cockpit anchor displaying Daily Goal Radial Progress Ring,
 * live streak/due momentum, and #1 Leitner Priority Problem quick launcher.
 */
export default function DailyFocusCard({
  dailyGoal = 2,
  todayAttempts = 0,
  streak = 0,
  dueCount = 0,
  topItem = null,
  totalProblems = 0,
  loading = false,
  error = null,
  onRetry = null,
  onQuickLog = null,
  onAddProblem = null,
}) {
  const { safeGoal, safeToday, pct, remaining, isComplete } = computeDailyGoalProgress(
    todayAttempts,
    dailyGoal
  );

  const R = 32;
  const C = 2 * Math.PI * R;
  const dashOffset = C * (1 - pct / 100);
  const ringRef = useRef(null);

  useEffect(() => {
    if (loading || pct <= 0 || !ringRef.current || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ringRef.current,
        { strokeDashoffset: C },
        { strokeDashoffset: dashOffset, duration: 0.65, ease: 'power3.out' }
      );
    }, ringRef);
    return () => ctx.revert();
  }, [loading, pct, C, dashOffset]);

  const topTiming = topItem ? formatPriorityTiming(topItem) : null;
  const topDiff = (topItem?.difficulty || 'medium').toLowerCase();
  const topDiffLabel = topDiff.charAt(0).toUpperCase() + topDiff.slice(1);
  const topTopic =
    Array.isArray(topItem?.topics) && topItem.topics.length > 0
      ? topItem.topics[0]
      : 'Algorithms';

  const diffTone =
    topDiff === 'hard'
      ? 'text-rose-600 dark:text-rose-400'
      : topDiff === 'medium'
        ? 'text-amber-600 dark:text-amber-400'
        : 'text-emerald-600 dark:text-emerald-400';

  return (
    <SpotlightCard
      as="article"
      spotlightColor="rgba(237, 134, 65, 0.1)"
      borderColor="rgba(237, 134, 65, 0.35)"
      className="p-4 sm:p-6 rounded-2xl specular-card border-t-2 border-t-accent/75 h-full relative"
    >
      {/* Clean hairline card surface (zero blurry corner smudge) */}

      {/* TOP SECTION: Daily Goal Radial Gauge + Streak & Due Summary */}
      <div className="relative flex items-center gap-3.5 sm:gap-5">
        {/* Radial SVG Ring */}
        <div className="relative w-[72px] h-[72px] sm:w-[76px] sm:h-[76px] shrink-0 flex items-center justify-center">
          <svg
            className="w-full h-full -rotate-90 transform overflow-visible"
            viewBox="0 0 80 80"
            role="img"
            aria-label={`Daily goal progress: ${safeToday} of ${safeGoal} completed`}
          >
            <circle
              cx="40"
              cy="40"
              r={R}
              stroke="var(--line)"
              strokeWidth="6.5"
              fill="transparent"
              opacity="0.65"
            />
            {pct > 0 && (
              <circle
                ref={ringRef}
                cx="40"
                cy="40"
                r={R}
                stroke={isComplete ? '#10b981' : 'var(--accent)'}
                strokeWidth="6.5"
                strokeDasharray={C}
                strokeDashoffset={dashOffset}
                strokeLinecap="round"
                fill="transparent"
              />
            )}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center select-none pointer-events-none">
            <span className="text-sm sm:text-base font-extrabold font-mono tabular-nums text-text leading-none">
              {safeToday}/{safeGoal}
            </span>
            <span className="text-[9px] font-mono uppercase tracking-wider text-muted mt-0.5">
              Today
            </span>
          </div>
        </div>

        {/* Mission Text & Minimalist Dot Indicators */}
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-mono uppercase tracking-widest font-semibold text-accent">
              Daily Mission
            </span>
            <Link
              to="/settings"
              className="text-[11px] font-mono text-muted hover:text-text transition-colors"
            >
              Edit goal
            </Link>
          </div>

          <h2 className="text-base sm:text-lg font-bold text-text tracking-tight leading-snug text-balance">
            {isComplete ? (
              <span className="inline-flex items-center gap-1.5">
                <span>Daily target complete</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              </span>
            ) : safeToday > 0 ? (
              `${remaining} more session${remaining > 1 ? 's' : ''} to reach your target`
            ) : (
              `Log ${safeGoal} practice session${safeGoal > 1 ? 's' : ''} today`
            )}
          </h2>

          {/* Clean Borderless Telemetry Indicators */}
          <div className="flex items-center flex-wrap gap-x-4 gap-y-1 text-xs text-text-secondary">
            <span className="inline-flex items-center gap-1.5">
              <Flame
                className={`w-3.5 h-3.5 ${
                  streak > 0 ? 'text-accent' : 'text-muted'
                }`}
              />
              <span className="font-mono tabular-nums">
                {streak > 0 ? `${streak}d streak` : '0d streak'}
              </span>
            </span>

            <Link
              to="/revision"
              className="inline-flex items-center gap-1.5 hover:text-text transition-colors"
            >
              <Clock
                className={`w-3.5 h-3.5 ${
                  dueCount > 0 ? 'text-amber-500' : 'text-emerald-500'
                }`}
              />
              <span className="font-mono tabular-nums">
                {error
                  ? 'Sync paused'
                  : dueCount > 0
                  ? `${dueCount} due for review`
                  : 'Revisions clear'}
              </span>
            </Link>
          </div>
        </div>
      </div>

      {/* HAIRLINE DIVIDER */}
      <div className="border-t border-line/60 my-4" />

      {/* BOTTOM SECTION: PRIORITY #1 NEXT-UP SPOTLIGHT */}
      <div className="relative">
        {loading ? (
          <div className="h-14 w-full animate-pulse flex flex-col justify-center space-y-2">
            <div className="h-3 w-32 bg-surface-2 rounded" />
            <div className="h-5 w-56 bg-surface-2 rounded" />
          </div>
        ) : error && !topItem ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-1">
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-rose-700 dark:text-rose-400">
                Couldn't sync today's queue telemetry
              </p>
              <p className="text-[11px] text-text-secondary">
                Check your connection and retry to load your next priority problem.
              </p>
            </div>
            {onRetry && (
              <button
                type="button"
                onClick={() => onRetry({ force: true })}
                className="w-full sm:w-auto h-9 px-3.5 rounded-xl bg-surface-2 border border-line text-xs font-mono text-accent hover:border-accent/40 cursor-pointer shrink-0"
              >
                Retry
              </button>
            )}
          </div>
        ) : topItem ? (
          <div className="space-y-2.5">
            {error && onRetry && (
              <div className="px-2.5 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/25 flex items-center justify-between gap-2 text-[11px] font-mono text-amber-700 dark:text-amber-400">
                <span>Telemetry sync incomplete</span>
                <button
                  type="button"
                  onClick={() => onRetry({ force: true })}
                  className="underline hover:text-text cursor-pointer shrink-0"
                >
                  Retry
                </button>
              </div>
            )}
            <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-wider text-text-secondary">
              <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
              <span>Up Next · Priority #1</span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <Link
                  to={`/problems/${topItem.id}`}
                  className="text-sm sm:text-base font-bold text-text hover:text-accent transition-colors truncate block"
                >
                  {topItem.title}
                </Link>
                <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-[11px] font-mono mt-0.5">
                  <span className={`font-semibold ${diffTone}`}>{topDiffLabel}</span>
                  <span className="text-muted">·</span>
                  <span className="text-text-secondary truncate max-w-[160px]">{topTopic}</span>
                  <span className="text-muted">·</span>
                  <span className={`font-semibold ${topTiming.className}`}>
                    {topTiming.text}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
                {onQuickLog && (
                  <button
                    type="button"
                    onClick={() => onQuickLog(topItem)}
                    className="flex-1 sm:flex-initial h-10 sm:h-9 px-3.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-semibold transition-all active:scale-95 inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>Log Practice</span>
                  </button>
                )}
                <Link
                  to={`/problems/${topItem.id}`}
                  className="flex-1 sm:flex-initial h-10 sm:h-9 px-3.5 sm:px-3 rounded-xl bg-surface-2/70 hover:bg-surface-hover border border-line text-xs font-medium text-text-secondary hover:text-text transition-colors inline-flex items-center justify-center gap-1"
                >
                  <span>Open</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-muted" />
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-mono text-accent font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{totalProblems > 0 ? 'All caught up' : 'Ready to begin'}</span>
              </div>
              <p className="text-xs text-text-secondary">
                {totalProblems > 0
                  ? 'No problems queued yet — pick any problem or add a new one to start tracking.'
                  : 'Add your first LeetCode or GFG problem to activate daily goals and spaced repetition.'}
              </p>
            </div>
            {onAddProblem && (
              <button
                type="button"
                onClick={onAddProblem}
                className="w-full sm:w-auto h-10 sm:h-9 px-3.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-semibold transition-all active:scale-95 inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Add Problem</span>
              </button>
            )}
          </div>
        )}
      </div>
    </SpotlightCard>
  );
}
