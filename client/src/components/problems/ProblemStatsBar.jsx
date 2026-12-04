import React, { useRef, useEffect } from 'react';
import gsap from 'gsap';
import { CheckCircle2, RotateCw, CircleDashed, Layers } from 'lucide-react';

/**
 * ProblemStatsBar
 * Responsive KPI summary component for the problems repository.
 * Displays total count with difficulty breakdown, solved count with percentage,
 * review count, and unattempted count.
 * Cards are interactive: clicking triggers the corresponding status filter.
 */
export default function ProblemStatsBar({
  problems = [],
  activeStatus = '',
  onStatusSelect,
  loading = false,
}) {
  const containerRef = useRef(null);
  const total = problems.length;

  // GSAP subtle staggered entrance (called unconditionally before early returns)
  useEffect(() => {
    if (!loading && containerRef.current && total > 0 && typeof window !== 'undefined') {
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!prefersReducedMotion) {
        gsap.fromTo(
          containerRef.current.querySelectorAll('.stat-kpi-card'),
          { opacity: 0, y: 10 },
          {
            opacity: 1,
            y: 0,
            duration: 0.28,
            stagger: 0.04,
            ease: 'power2.out',
            clearProps: 'opacity,transform',
          }
        );
      }
    }
  }, [loading, total]);

  if (loading) {
    return (
      <div>
        {/* Mobile Compact Strip Skeleton (< sm) matching loaded 4-col strip */}
        <div className="block sm:hidden p-2.5 rounded-2xl specular-card animate-pulse">
          <div className="grid grid-cols-4 divide-x divide-line/60 text-center">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="px-1.5 py-1 flex flex-col items-center justify-center gap-1.5">
                <div className="h-2.5 bg-surface-2 rounded w-10" />
                <div className="h-5 bg-surface-2 rounded w-7" />
                <div className="h-2 bg-surface-2 rounded w-11" />
              </div>
            ))}
          </div>
        </div>

        {/* Desktop & Tablet 4-Card Skeleton (>= sm) */}
        <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-3 animate-pulse">
          {[...Array(4)].map((_, i) => (
            <div
              key={i}
              className="p-3.5 rounded-2xl specular-card min-h-[88px] flex flex-col justify-between"
            >
              <div className="h-3 bg-surface-2 rounded w-20" />
              <div className="h-6 bg-surface-2 rounded w-14 my-1" />
              <div className="h-2.5 bg-surface-2 rounded w-28" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (total === 0) return null;

  const solvedCount = problems.filter((p) => p.latestAttempt?.status === 'solved').length;
  const reviewCount = problems.filter((p) => p.latestAttempt?.status === 'revisit_needed').length;
  const struggledCount = problems.filter((p) => p.latestAttempt?.status === 'struggled').length;
  const unattemptedCount = problems.filter((p) => !p.latestAttempt).length;

  const easyCount = problems.filter((p) => p.difficulty === 'easy').length;
  const mediumCount = problems.filter((p) => p.difficulty === 'medium').length;
  const hardCount = problems.filter((p) => p.difficulty === 'hard').length;

  const solvedPct = total > 0 ? Math.round((solvedCount / total) * 100) : 0;

  const cards = [
    {
      id: 'all',
      statusValue: '',
      label: 'Total Tracked',
      value: total,
      subtext: `${easyCount}E · ${mediumCount}M · ${hardCount}H`,
      icon: Layers,
      colorClass: 'text-text',
      activeBorder: 'ring-1 ring-accent/45 border-accent/60',
      borderTop: 'border-t-2 border-t-accent/80',
      badge: 'All',
      badgeClass: 'text-text-secondary bg-surface-2 border-line',
    },
    {
      id: 'solved',
      statusValue: 'solved',
      label: 'Solved',
      value: solvedCount,
      subtext: `${solvedPct}% complete`,
      icon: CheckCircle2,
      colorClass: 'text-emerald-600 dark:text-emerald-400',
      activeBorder: 'ring-1 ring-emerald-500/40 border-emerald-500/60',
      borderTop: 'border-t-2 border-t-emerald-500/80',
      badge: `${solvedPct}%`,
      badgeClass: 'text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/25',
    },
    {
      id: 'review',
      statusValue: 'revisit_needed',
      label: 'Needs Review',
      value: reviewCount,
      subtext:
        struggledCount > 0
          ? `${struggledCount} struggled also pending`
          : reviewCount > 0
          ? 'Requires rehearsal'
          : 'All clear',
      icon: RotateCw,
      colorClass: 'text-amber-600 dark:text-amber-400',
      activeBorder: 'ring-1 ring-amber-500/40 border-amber-500/60',
      borderTop: 'border-t-2 border-t-amber-500/80',
      badge: reviewCount > 0 ? 'Priority' : 'Good',
      badgeClass:
        reviewCount > 0
          ? 'text-amber-700 dark:text-amber-400 bg-amber-500/10 border-amber-500/25'
          : 'text-text-secondary bg-surface-2 border-line',
    },
    {
      id: 'unattempted',
      statusValue: 'not_attempted',
      label: 'Unattempted',
      value: unattemptedCount,
      subtext: unattemptedCount === 1 ? '1 in backlog' : `${unattemptedCount} in backlog`,
      icon: CircleDashed,
      colorClass: 'text-purple-600 dark:text-purple-400',
      activeBorder: 'ring-1 ring-purple-500/40 border-purple-500/60',
      borderTop: 'border-t-2 border-t-purple-500/70',
      badge: `${total - unattemptedCount}/${total} tried`,
      badgeClass: 'text-text-secondary bg-surface-2 border-line',
    },
  ];

  return (
    <div ref={containerRef}>
      {/* Mobile Compact Strip (< sm) */}
      <div className="block sm:hidden p-2.5 rounded-2xl specular-card">
        <div className="grid grid-cols-4 divide-x divide-line/60 text-center">
          {cards.map((c) => {
            const isSelected =
              c.statusValue === '' ? activeStatus === '' : activeStatus === c.statusValue;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onStatusSelect?.(isSelected && c.statusValue !== '' ? '' : c.statusValue)}
                className={`px-1 py-1 rounded-lg transition-all active:scale-95 cursor-pointer ${isSelected ? 'bg-surface-2 font-semibold' : 'hover:bg-surface-2/50'
                  }`}
              >
                <span className="text-[9px] font-mono uppercase text-text-secondary tracking-wider block truncate">
                  {c.id === 'all'
                    ? 'Total'
                    : c.id === 'review'
                      ? 'Review'
                      : c.id === 'unattempted'
                        ? 'Untried'
                        : c.label}
                </span>
                <span className={`text-lg font-bold font-mono block my-0.5 tabular-nums ${c.colorClass}`}>
                  {c.value}
                </span>
                <span className="text-[9px] text-muted block truncate font-mono">
                  {c.id === 'all'
                    ? `${easyCount}/${mediumCount}/${hardCount}`
                    : c.id === 'solved'
                    ? `${solvedPct}%`
                    : c.id === 'review'
                    ? reviewCount > 0
                      ? `${reviewCount} due`
                      : 'Clear'
                    : `${total - unattemptedCount} tried`}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Desktop & Tablet 4-Card Grid (>= sm) */}
      <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {cards.map((c) => {
          const Icon = c.icon;
          const isSelected =
            c.statusValue === '' ? activeStatus === '' : activeStatus === c.statusValue;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => onStatusSelect?.(isSelected && c.statusValue !== '' ? '' : c.statusValue)}
              className={`stat-kpi-card p-3.5 rounded-2xl specular-card specular-card-hover text-left transition-all duration-150 active:scale-[0.99] flex flex-col justify-between min-h-[88px] cursor-pointer ${c.borderTop
                } ${isSelected ? c.activeBorder : ''}`}
            >
              <div className="flex items-center justify-between w-full gap-2">
                <span className="text-xs font-medium text-text-secondary tracking-wide flex items-center gap-1.5 truncate">
                  <Icon className="w-3.5 h-3.5 text-muted shrink-0" />
                  <span className="truncate">{c.label}</span>
                </span>
                <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border shrink-0 ${c.badgeClass}`}>
                  {c.badge}
                </span>
              </div>

              <div className="my-1 flex items-baseline justify-between w-full gap-2">
                <span className={`text-2xl font-mono font-bold tracking-tight tabular-nums ${c.colorClass}`}>
                  {c.value}
                </span>
                <span className="text-[11px] font-mono text-text-secondary truncate">
                  {c.subtext}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
