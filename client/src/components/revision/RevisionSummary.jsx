import React, { useRef, useEffect } from 'react';
import { getRevisionTimingState, formatPriorityScore } from '../../lib/revisionUtils.js';
import SpotlightCard from '../common/SpotlightCard.jsx';
import { animateStaggerReveal } from '../../lib/motion.js';

const STATUS_LABELS = {
  solved: 'Solved',
  revisit_needed: 'Revisit needed',
  struggled: 'Struggled',
};

/**
 * RevisionSummary: Compact KPI row summarizing the active revision queue.
 * Displays Queue Depth, Due Today (urgency focal point), and 7-Day Velocity.
 */
export default function RevisionSummary({ queue = [], loading = false, velocity = null }) {
  const desktopRowRef = useRef(null);

  useEffect(() => {
    if (loading || !desktopRowRef.current) return;
    return animateStaggerReveal(desktopRowRef.current, '[data-gsap-rev-kpi]', {
      y: 10,
      duration: 0.28,
      stagger: 0.045,
    });
  }, [loading]);

  if (loading) {
    return (
      <div>
        {/* Mobile Compact 3-Column Strip Skeleton (< sm) matching loaded strip */}
        <div className="block sm:hidden p-3 rounded-2xl specular-card animate-pulse">
          <div className="grid grid-cols-3 divide-x divide-line/60 text-center">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="px-1.5 py-0.5 flex flex-col items-center justify-center gap-1.5">
                <div className="h-2.5 bg-surface-2 rounded w-12" />
                <div className="h-6 bg-surface-2 rounded w-8" />
                <div className="h-2 bg-surface-2 rounded w-14" />
              </div>
            ))}
          </div>
        </div>

        {/* Desktop 3-Card Row Skeleton (>= sm) */}
        <div className="hidden sm:grid sm:grid-cols-3 gap-4 animate-pulse">
          {[...Array(3)].map((_, i) => (
            <div
              key={i}
              className="p-4 rounded-xl bg-surface border border-line shadow-xs min-h-[104px] flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <div className="h-3.5 bg-surface-2 rounded w-24" />
                <div className="h-4 bg-surface-2 rounded w-16" />
              </div>
              <div className="h-7 bg-surface-2 rounded w-14 my-2" />
              <div className="h-3 bg-surface-2 rounded w-36" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const safeQueue = Array.isArray(queue) ? queue : [];
  const queueLength = safeQueue.length;
  const dueCount = safeQueue.filter((item) => {
    if (!item) return false;
    const timing = getRevisionTimingState(item.daysSinceLastAttempt, item.intervalDays);
    return timing.state === 'due' || timing.state === 'overdue';
  }).length;
  const topItem = queueLength > 0 ? safeQueue[0] : null;

  return (
    <div>
      {/* 1. Mobile Compact 3-Column Strip (< sm): Saves 380px vertical height */}
      <div className="block sm:hidden p-3 rounded-2xl specular-card">
        <div className="grid grid-cols-3 divide-x divide-line/60 text-center">
          {/* Queue Depth */}
          <div className="px-1">
            <span className="text-[10px] font-mono uppercase text-muted tracking-wider block">
              Queue
            </span>
            <span className="text-xl font-bold font-mono tabular-nums text-text block my-0.5">
              {queueLength}
            </span>
            <span className="text-[9.5px] text-muted block truncate">
              Top 20 max
            </span>
          </div>

          {/* Due Today */}
          <div className="px-1">
            <span className="text-[10px] font-mono uppercase text-amber-600 dark:text-amber-400 tracking-wider flex items-center justify-center gap-1">
              {dueCount > 0 && <span className="w-1.5 h-1.5 rounded-full bg-amber-500 dark:bg-amber-400 animate-pulse shadow-[0_0_6px_rgba(251,191,36,0.6)]" />}
              Due Now
            </span>
            <span className="text-xl font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400 block my-0.5">
              {dueCount}
            </span>
            <span className="text-[9.5px] text-muted block truncate">
              {dueCount > 0 ? 'Needs review' : 'All clear'}
            </span>
          </div>

          {/* 7-Day Velocity */}
          <div className="px-1">
            <span className="text-[10px] font-mono uppercase text-accent tracking-wider block">
              7D Velocity
            </span>
            <span className="text-xl font-bold font-mono tabular-nums text-text block my-0.5">
              {velocity !== null ? velocity : '—'}
            </span>
            <span className="text-[9.5px] text-muted block truncate">
              Reviews
            </span>
          </div>
        </div>
      </div>

      {/* 2. Desktop 3-Card Row (>= sm) */}
      <div ref={desktopRowRef} className="hidden sm:grid sm:grid-cols-3 gap-4">
        {/* 1. Queue Depth */}
        <SpotlightCard
          data-gsap-rev-kpi
          spotlightColor="rgba(237, 134, 65, 0.12)"
          borderColor="rgba(237, 134, 65, 0.38)"
          className="p-4 rounded-xl specular-card specular-card-hover border-t-2 border-t-accent/70 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-text-secondary tracking-wide">Queue depth</span>
            <span className="text-[10px] font-mono tabular-nums text-muted bg-surface-2 px-1.5 py-0.5 rounded border border-line">
              Top 20 max
            </span>
          </div>
          <div className="my-2 text-2xl sm:text-3xl font-mono tabular-nums font-semibold tracking-tight text-text">
            {queueLength}
          </div>
          <div className="text-[11px] text-muted">
            {queueLength === 1 ? '1 problem requiring attention' : `${queueLength} problems requiring attention`}
          </div>
        </SpotlightCard>

        {/* 2. Due Today (Urgency Focal Point) */}
        <SpotlightCard
          data-gsap-rev-kpi
          spotlightColor="rgba(245, 158, 11, 0.14)"
          borderColor="rgba(245, 158, 11, 0.4)"
          className="p-4 rounded-xl specular-card specular-card-hover border-t-2 border-t-amber-500/80 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-text-secondary tracking-wide">Due today</span>
            <span
              className={`text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded border ${dueCount > 0
                  ? 'text-amber-700 dark:text-amber-400 bg-amber-500/10 border-amber-500/30'
                  : 'text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
                }`}
            >
              {dueCount > 0 ? 'Action needed' : 'All clear'}
            </span>
          </div>
          <div className="my-2 text-2xl sm:text-3xl font-mono tabular-nums font-semibold tracking-tight text-text flex items-baseline gap-2">
            <span>{dueCount}</span>
            {dueCount > 0 && (
              <span className="text-xs font-sans font-normal text-amber-700 dark:text-amber-400/90">
                ready for review
              </span>
            )}
          </div>
          <div className="text-[11px] text-muted">
            At or past target revision interval
          </div>
        </SpotlightCard>

        {/* 3. 7-Day Velocity / Review Throughput */}
        <SpotlightCard
          data-gsap-rev-kpi
          spotlightColor="rgba(99, 102, 241, 0.12)"
          borderColor="rgba(99, 102, 241, 0.38)"
          className="p-4 rounded-xl specular-card specular-card-hover border-t-2 border-t-indigo-500/70 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-text-secondary tracking-wide">
              {velocity !== null ? '7-Day velocity' : 'Most urgent'}
            </span>
            <span className="text-[10px] font-mono tabular-nums text-accent bg-accent/10 border border-accent/20 px-1.5 py-0.5 rounded">
              {velocity !== null ? 'Throughput' : 'Rank 01'}
            </span>
          </div>
          {velocity !== null ? (
            <>
              <div className="my-2 text-2xl sm:text-3xl font-mono tabular-nums font-semibold tracking-tight text-text flex items-baseline gap-1.5">
                <span>{velocity}</span>
                <span className="text-xs font-sans font-normal text-muted">
                  {velocity === 1 ? 'review' : 'reviews'}
                </span>
              </div>
              <div className="text-[11px] text-muted">
                Completed attempts in past 7 days
              </div>
            </>
          ) : (
            <>
              <div className="my-2 text-base sm:text-lg font-semibold tracking-tight text-text truncate">
                {topItem ? topItem.title : '—'}
              </div>
              <div className="text-[11px] text-muted truncate">
                {topItem
                  ? `Priority ${formatPriorityScore(topItem.priorityScore)} · ${STATUS_LABELS[topItem.latestStatus] || topItem.latestStatus || 'Recorded'}`
                  : 'No items in queue'}
              </div>
            </>
          )}
        </SpotlightCard>
      </div>
    </div>
  );
}
