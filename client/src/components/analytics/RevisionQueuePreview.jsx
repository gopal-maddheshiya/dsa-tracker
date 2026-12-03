import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Clock, ArrowRight, CheckCircle2, Plus } from 'lucide-react';
import SpotlightCard from '../common/SpotlightCard.jsx';
import { getRevisionTimingState } from '../../lib/revisionUtils.js';

/**
 * Compute concise, human-friendly timing text and semantic Light/Dark styling.
 */
function getQueueRowMeta(item) {
  const daysElapsed = item.daysSinceLastAttempt || 0;
  const interval = item.intervalDays || 3;
  const timing = getRevisionTimingState(daysElapsed, interval);

  if (timing.state === 'overdue') {
    const overdueDays = Math.max(1, Math.round(daysElapsed - interval));
    return {
      dueText: `${overdueDays}d overdue`,
      dueColor: 'text-rose-600 dark:text-rose-400',
      dotClass: 'bg-rose-500',
      clockColor: 'text-rose-600 dark:text-rose-400',
    };
  }

  if (timing.state === 'due') {
    return {
      dueText: 'Due today',
      dueColor: 'text-amber-600 dark:text-amber-400',
      dotClass: 'bg-amber-500',
      clockColor: 'text-amber-600 dark:text-amber-400',
    };
  }

  const remaining = Math.max(1, Math.round(interval - daysElapsed));
  const isTomorrow = remaining <= 1;
  return {
    dueText: isTomorrow ? 'Due tomorrow' : `In ${remaining}d`,
    dueColor: isTomorrow ? 'text-amber-600 dark:text-amber-400' : 'text-text-secondary',
    dotClass: isTomorrow ? 'bg-amber-500' : 'bg-blue-500',
    clockColor: isTomorrow ? 'text-amber-600 dark:text-amber-400' : 'text-blue-600 dark:text-blue-400',
  };
}

/**
 * RevisionQueuePreview: Clean hairline-divided spaced repetition feed.
 * Lets users jump to problem details or trigger inline attempt logging without leaving the dashboard.
 */
export default function RevisionQueuePreview({
  queue = [],
  loading = false,
  error = null,
  onRetry = null,
  onQuickLog = null,
  skipFirst = false,
}) {
  const safeQueue = Array.isArray(queue) ? queue : [];
  const hasItems = safeQueue.length > 0;
  const displayItems = hasItems
    ? skipFirst
      ? safeQueue.slice(1, 5)
      : safeQueue.slice(0, 4)
    : [];

  const dueCount = useMemo(() => {
    return safeQueue.filter((item) => {
      const timing = getRevisionTimingState(item?.daysSinceLastAttempt, item?.intervalDays);
      return timing.state === 'due' || timing.state === 'overdue';
    }).length;
  }, [safeQueue]);

  return (
    <SpotlightCard
      as="article"
      spotlightColor="rgba(237, 134, 65, 0.08)"
      borderColor="rgba(237, 134, 65, 0.28)"
      className="p-4 sm:p-5 rounded-2xl specular-card h-full"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="text-sm sm:text-base font-bold text-text tracking-tight">
              Revision Queue
            </h2>
            {!loading && !error && hasItems && (
              dueCount > 0 ? (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold text-amber-700 dark:text-amber-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                  {dueCount} due
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  On schedule
                </span>
              )
            )}
          </div>
          <p className="text-[11px] sm:text-xs text-text-secondary mt-0.5">
            Next up via Leitner spaced repetition
          </p>
        </div>

        <Link
          to="/revision"
          className="text-xs font-medium text-accent hover:text-accent-hover transition-colors flex items-center gap-1 shrink-0 mt-0.5"
        >
          <span>View All</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Hairline-Divided Feed */}
      <div className="flex-1 flex flex-col justify-center">
        {loading ? (
          <div className="space-y-3 animate-pulse py-2">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-11 bg-surface-2/40 rounded-xl" />
            ))}
          </div>
        ) : error ? (
          <div className="py-8 border border-line rounded-xl text-center text-xs text-text-secondary bg-surface-2/20">
            Failed to load revision queue
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="block mx-auto mt-2 px-3 py-1 rounded-lg bg-surface-2 border border-line text-accent font-mono hover:border-accent/40 cursor-pointer"
              >
                Retry
              </button>
            )}
          </div>
        ) : !hasItems ? (
          <div className="py-8 border border-dashed border-line rounded-xl flex flex-col items-center justify-center p-4 text-center bg-surface-2/10">
            <div className="w-8 h-8 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mb-1.5">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <p className="text-xs font-semibold text-text">Queue is clear!</p>
            <p className="text-[11px] text-text-secondary mt-0.5 max-w-[240px]">
              Log a practice attempt to populate your spaced repetition queue.
            </p>
            <Link
              to="/problems"
              className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-accent hover:text-accent-hover bg-accent/10 border border-accent/25 rounded-lg transition-colors"
            >
              <span>Explore problems</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        ) : displayItems.length === 0 ? (
          <div className="py-8 border border-dashed border-line rounded-xl flex flex-col items-center justify-center p-4 text-center bg-surface-2/10">
            <div className="w-8 h-8 rounded-full bg-accent/10 border border-accent/20 text-accent flex items-center justify-center mb-1.5">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <p className="text-xs font-semibold text-text">Only 1 item queued</p>
            <p className="text-[11px] text-text-secondary mt-0.5 max-w-[240px]">
              Your top priority review is spotlighted in Daily Mission above.
            </p>
            <Link
              to="/revision"
              className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-accent hover:text-accent-hover bg-accent/10 border border-accent/25 rounded-lg transition-colors"
            >
              <span>Open revision queue</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-line/50">
            {displayItems.map((item) => {
              const diff = (item.difficulty || 'medium').toLowerCase();
              const capDiff = diff.charAt(0).toUpperCase() + diff.slice(1);
              const firstTopic =
                Array.isArray(item.topics) && item.topics.length > 0
                  ? item.topics[0]
                  : 'Algorithms';

              const { dueText, dueColor, clockColor } = getQueueRowMeta(item);

              const diffColor =
                diff === 'hard'
                  ? 'text-rose-600 dark:text-rose-400'
                  : diff === 'medium'
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-emerald-600 dark:text-emerald-400';

              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2.5 py-2.5 px-2 -mx-2 rounded-xl hover:bg-surface-2/50 transition-colors"
                >
                  {/* Primary Problem Link (no nested interactive elements) */}
                  <Link
                    to={`/problems/${item.id}`}
                    className="flex items-center gap-2.5 min-w-0 flex-1 group/link focus:outline-none"
                  >
                    <Clock className={`w-4 h-4 shrink-0 ${clockColor}`} />

                    <div className="min-w-0 flex-1">
                      <span className="text-xs sm:text-[13px] font-semibold text-text group-hover/link:text-accent transition-colors truncate block">
                        {item.title}
                      </span>

                      <div className="flex items-center gap-1.5 mt-0.5 min-w-0 overflow-hidden text-[10px] font-mono">
                        <span className={`font-semibold shrink-0 ${diffColor}`}>
                          {capDiff}
                        </span>
                        <span className="text-muted shrink-0">·</span>
                        <span className="text-text-secondary truncate min-w-0">
                          {firstTopic}
                        </span>
                        <span className="text-muted shrink-0">·</span>
                        <span className={`font-semibold whitespace-nowrap shrink-0 ${dueColor}`}>
                          {dueText}
                        </span>
                      </div>
                    </div>
                  </Link>

                  {/* Quick Log Ghost Action Button */}
                  {onQuickLog ? (
                    <button
                      type="button"
                      onClick={() => onQuickLog(item)}
                      aria-label={`Log practice attempt for ${item.title}`}
                      title={`Log practice attempt for ${item.title}`}
                      className="h-8 sm:h-7 px-3 sm:px-2.5 rounded-lg bg-surface-2/60 hover:bg-accent hover:text-white border border-line/70 hover:border-accent text-[11px] font-mono font-semibold text-text-secondary transition-all inline-flex items-center gap-1 shrink-0 cursor-pointer active:scale-95"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Log</span>
                    </button>
                  ) : (
                    <Link
                      to={`/problems/${item.id}`}
                      aria-label={`Open ${item.title}`}
                      className="p-1.5 rounded-lg text-muted hover:text-accent transition-colors shrink-0"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </SpotlightCard>
  );
}
