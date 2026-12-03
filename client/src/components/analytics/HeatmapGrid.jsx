import React, { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { Flame, CalendarCheck, Target, Zap, X, ArrowRight } from 'lucide-react';
import SpotlightCard from '../common/SpotlightCard.jsx';
import {
  generateHeatmapGrid,
  formatHeatmapTooltipDate,
  toUtcDateString,
} from '../../lib/analyticsUtils.js';

function getCellColor(count) {
  if (!count || count === 0) return 'bg-black/[0.045] dark:bg-white/[0.045] border-transparent';
  if (count === 1) return 'bg-[#86efac] dark:bg-[#064e3b] border-[#4ade80]/50 dark:border-[#047857]/60';
  if (count === 2) return 'bg-[#4ade80] dark:bg-[#059669] border-[#22c55e]/60 dark:border-[#10b981]/70';
  if (count === 3) return 'bg-[#22c55e] dark:bg-[#10b981] border-[#16a34a]/80 dark:border-[#34d399]/80 shadow-[0_0_6px_rgba(34,197,94,0.28)]';
  return 'bg-[#16a34a] dark:bg-[#4ade80] border-[#15803d] dark:border-[#86efac] shadow-[0_0_10px_rgba(74,222,128,0.45)]';
}

const HEATMAP_RANGES = [
  { weeks: 12, label: '12W' },
  { weeks: 26, label: '6M' },
];

/**
 * Compute consecutive active days streak up to today or yesterday in local calendar coordinates.
 */
export function computeCurrentStreak(data = [], localTodayAnchor = null) {
  if (!Array.isArray(data) || data.length === 0) return 0;

  const activeSet = new Set();
  data.forEach((d) => {
    if (d?.date && Number(d.count) > 0) {
      activeSet.add(d.date);
    }
  });
  if (activeSet.size === 0) return 0;

  const now = new Date();
  const anchor =
    localTodayAnchor ||
    new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const todayStr = toUtcDateString(anchor);

  const yesterday = new Date(anchor);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  const yesterdayStr = toUtcDateString(yesterday);

  let cursor = null;
  if (activeSet.has(todayStr)) {
    cursor = new Date(anchor);
  } else if (activeSet.has(yesterdayStr)) {
    cursor = yesterday;
  } else {
    return 0;
  }

  let streak = 0;
  while (cursor) {
    const dateKey = toUtcDateString(cursor);
    if (!activeSet.has(dateKey)) break;
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

/**
 * HeatmapGrid: Interactive Daily Practice Consistency calendar with click inspection,
 * local-timezone anchor alignment, segmented window toggle, and streak metrics.
 */
export default function HeatmapGrid({
  data = [],
  loading = false,
  error = null,
  onRetry = null,
}) {
  const [hoveredCell, setHoveredCell] = useState(null);
  const [selectedCell, setSelectedCell] = useState(null);
  const [hasManualRange, setHasManualRange] = useState(false);
  const [weeksCount, setWeeksCount] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth < 640 ? 12 : 26
  );
  const [todayTick, setTodayTick] = useState(0);

  // Refresh anchor date at midnight / tab focus and sync responsive weeksCount before manual override
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleResize = () => {
      if (!hasManualRange) {
        setWeeksCount(window.innerWidth < 640 ? 12 : 26);
      }
    };
    const handleFocus = () => setTodayTick((t) => t + 1);
    window.addEventListener('resize', handleResize);
    window.addEventListener('focus', handleFocus);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('focus', handleFocus);
    };
  }, [hasManualRange]);

  // Align anchor date to user's local calendar date so "Today" matches timezone-aware backend data
  const localTodayAnchor = useMemo(() => {
    const now = new Date();
    return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  }, [todayTick]);

  const { weeks, monthHeaders, activeDaysCount = 0 } = useMemo(() => {
    return generateHeatmapGrid(data, localTodayAnchor, weeksCount);
  }, [data, localTodayAnchor, weeksCount]);

  // Suppress back-to-back month labels less than 2 columns apart in 6M mode so text never overlaps
  const visibleMonthMap = useMemo(() => {
    const map = new Map();
    let lastPlacedIdx = -10;
    monthHeaders.forEach((m) => {
      if (m.weekIndex - lastPlacedIdx >= 2) {
        map.set(m.weekIndex, m.label);
        lastPlacedIdx = m.weekIndex;
      }
    });
    return map;
  }, [monthHeaders]);

  const currentStreak = useMemo(() => computeCurrentStreak(data, localTodayAnchor), [data, localTodayAnchor]);

  const totalDays = weeks.length * 7;
  const consistencyPct = totalDays > 0 ? Math.round((activeDaysCount / totalDays) * 100) : 0;

  // Count attempts in trailing 7 real days up to localTodayAnchor (even if current week only just started)
  const recent7Solves = useMemo(() => {
    const allDays = weeks.flat();
    const todayIdx = allDays.findIndex((d) => d.isToday);
    if (todayIdx >= 0) {
      const sliceStart = Math.max(0, todayIdx - 6);
      return allDays
        .slice(sliceStart, todayIdx + 1)
        .reduce((sum, d) => sum + (d.count || 0), 0);
    }
    const lastWeek = weeks.length > 0 ? weeks[weeks.length - 1] : [];
    return lastWeek.reduce((sum, d) => sum + (d.count || 0), 0);
  }, [weeks]);

  useEffect(() => {
    if (!hoveredCell) return;
    const handleDismiss = () => setHoveredCell(null);
    window.addEventListener('scroll', handleDismiss, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleDismiss);
    };
  }, [hoveredCell]);

  return (
    <SpotlightCard
      as="article"
      spotlightColor="rgba(16, 185, 129, 0.08)"
      borderColor="rgba(16, 185, 129, 0.28)"
      className="p-4 sm:p-5 rounded-2xl specular-card h-full"
      contentClassName="card-container"
    >
      {/* Header */}
      <div className="mb-3 space-y-0.5">
        <div className="flex items-start justify-between gap-2">
          <h2 className="text-sm sm:text-base font-bold text-text tracking-tight pt-0.5">
            Practice Consistency
          </h2>

          {/* Instant 12W / 6M Segmented Switcher */}
          <div
            role="group"
            aria-label="Heatmap duration"
            className="inline-flex items-center p-0.5 rounded-xl bg-surface-2/80 border border-line shrink-0"
          >
            {HEATMAP_RANGES.map((opt) => {
              const active = weeksCount === opt.weeks;
              return (
                <button
                  key={opt.weeks}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setHasManualRange(true);
                    setWeeksCount(opt.weeks);
                    setSelectedCell(null);
                  }}
                  className={`px-2.5 py-1.5 sm:py-1 rounded-lg text-[11px] font-mono font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-surface text-text shadow-xs border border-line/80'
                      : 'text-text-secondary hover:text-text border border-transparent'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <p className="text-[11px] sm:text-xs text-text-secondary">
          Daily attempt cadence · select any square to inspect
        </p>
      </div>

      {/* Main Heatmap Container */}
      <div className="relative w-full">
        {loading ? (
          <div className="h-28 w-full animate-pulse bg-surface-2/40 rounded-xl" />
        ) : error ? (
          <div className="h-28 border border-line rounded-xl flex flex-col items-center justify-center text-xs text-text-secondary bg-surface-2/20 p-4">
            <span>Failed to load consistency heatmap</span>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="mt-2 px-3 py-1 rounded-lg bg-surface-2 border border-line text-accent font-mono hover:border-accent/40 cursor-pointer"
              >
                Retry
              </button>
            )}
          </div>
        ) : (
          <div className="w-full select-none p-1">
            {/* Unified CSS Grid: guarantees zero horizontal cutoff, capped 12W cube size, and exact day label row alignment */}
            <div
              className={`grid items-center w-full ${
                weeksCount <= 12
                  ? 'gap-[3px] sm:gap-1 max-w-[232px] sm:max-w-[290px] mx-auto'
                  : 'gap-[2px] sm:gap-1'
              }`}
              style={{
                gridTemplateColumns: `auto repeat(${weeks.length}, minmax(0, 1fr))`,
              }}
            >
              {/* Row 0: Dynamic Month Headers */}
              <div aria-hidden="true" />
              {weeks.map((_, wIdx) => {
                const label = visibleMonthMap.get(wIdx);
                return (
                  <div key={`mh-${wIdx}`} className="relative h-3.5 min-w-0 mb-0.5">
                    {label && (
                      <span
                        className={`absolute top-0 text-[9px] sm:text-[10px] font-mono text-text-secondary leading-none whitespace-nowrap ${
                          wIdx >= weeks.length - 2 ? 'right-0' : 'left-0'
                        }`}
                      >
                        {label}
                      </span>
                    )}
                  </div>
                );
              })}

              {/* Rows 1..7: Day Labels aligned identically to each weekday row */}
              {[0, 1, 2, 3, 4, 5, 6].map((dayIdx) => {
                const dayLabel = dayIdx === 1 ? 'Mon' : dayIdx === 3 ? 'Wed' : dayIdx === 5 ? 'Fri' : '';
                return (
                  <React.Fragment key={`row-${dayIdx}`}>
                    <span className="pr-1.5 sm:pr-2 text-[9px] font-mono text-text-secondary leading-none text-right select-none whitespace-nowrap">
                      {dayLabel}
                    </span>

                    {weeks.map((week, wIdx) => {
                      const day = week[dayIdx];
                      if (!day) {
                        return <div key={`empty-${wIdx}-${dayIdx}`} className="aspect-square w-full min-w-0" />;
                      }
                      const colorClass = getCellColor(day.count);
                      const isHovered = hoveredCell?.date === day.date;
                      const isSelected = selectedCell?.date === day.date;
                      const dateLabel = formatHeatmapTooltipDate(day.date);

                      return (
                        <button
                          key={day.date}
                          type="button"
                          data-date={day.date}
                          data-count={day.count || 0}
                          aria-label={`${dateLabel}: ${day.count || 0} attempts`}
                          aria-pressed={isSelected}
                          onMouseEnter={(e) => {
                            const rect = e.currentTarget.getBoundingClientRect();
                            setHoveredCell({
                              ...day,
                              x: rect.left + rect.width / 2,
                              y: rect.top,
                            });
                          }}
                          onMouseLeave={() => setHoveredCell(null)}
                          onFocus={(e) => {
                            const rect = e.currentTarget.getBoundingClientRect();
                            setHoveredCell({
                              ...day,
                              x: rect.left + rect.width / 2,
                              y: rect.top,
                            });
                          }}
                          onBlur={() => setHoveredCell(null)}
                          onClick={() =>
                            setSelectedCell((prev) => (prev?.date === day.date ? null : day))
                          }
                          className={`aspect-square w-full min-w-0 block border cursor-pointer transition-all duration-150 focus:outline-none ${
                            weeksCount <= 12
                              ? 'rounded-[3px]'
                              : 'rounded-[2px] sm:rounded-[3px]'
                          } ${colorClass} ${
                            isSelected
                              ? 'ring-2 ring-accent scale-125 z-20'
                              : isHovered
                                ? 'ring-2 ring-text/60 scale-125 z-10'
                                : day.isToday
                                  ? 'ring-1 ring-accent/60'
                                  : ''
                          }`}
                        />
                      );
                    })}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Non-clipped Scale Legend */}
      {!loading && !error && (
        <div className="flex items-center justify-end gap-1.5 text-[10px] font-mono text-text-secondary mt-2 pr-0.5">
          <span>Less</span>
          <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-[2.5px] bg-black/[0.045] dark:bg-white/[0.045]" />
          <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-[2.5px] bg-[#86efac] dark:bg-[#064e3b]" />
          <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-[2.5px] bg-[#4ade80] dark:bg-[#059669]" />
          <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-[2.5px] bg-[#22c55e] dark:bg-[#10b981]" />
          <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-[2.5px] bg-[#16a34a] dark:bg-[#4ade80]" />
          <span>More</span>
        </div>
      )}

      {/* Selected Day Interactive Inspector (Shown when user clicks or taps any cell) */}
      {selectedCell && (
        <div className="mt-2.5 px-3 py-2 rounded-xl bg-surface-2/80 border border-accent/30 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-2.5 h-2.5 rounded-sm shrink-0 border ${getCellColor(selectedCell.count)}`}
            />
            <span className="font-mono font-semibold text-text truncate">
              {formatHeatmapTooltipDate(selectedCell.date)}
            </span>
            <span className="text-text-secondary">
              · {selectedCell.count || 0} {selectedCell.count === 1 ? 'attempt' : 'attempts'}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to={`/problems?date=${encodeURIComponent(selectedCell.date)}`}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-accent hover:text-accent-hover transition-colors"
            >
              <span>Log / View</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
            <button
              type="button"
              onClick={() => setSelectedCell(null)}
              aria-label="Clear selected day"
              className="p-0.5 rounded hover:bg-surface text-muted hover:text-text transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Clean Borderless 4-Metric Telemetry Strip */}
      <div className="heatmap-metrics pt-3 mt-3 border-t border-line/50">
        <div className="flex items-center gap-2.5 px-2 py-1.5 rounded-xl hover:bg-surface-2/40 transition-colors">
          <Flame className="w-4 h-4 text-orange-600 dark:text-[#ed8641] shrink-0" />
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-bold font-mono tabular-nums text-text leading-tight">
              {currentStreak}d
            </div>
            <div className="text-[10px] text-text-secondary font-medium truncate">
              Streak
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 px-2 py-1.5 rounded-xl hover:bg-surface-2/40 transition-colors">
          <CalendarCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-bold font-mono tabular-nums text-text leading-tight">
              {activeDaysCount}
            </div>
            <div className="text-[10px] text-text-secondary font-medium truncate">
              Active days
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 px-2 py-1.5 rounded-xl hover:bg-surface-2/40 transition-colors">
          <Target className="w-4 h-4 text-cyan-700 dark:text-[#5ebdbc] shrink-0" />
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-bold font-mono tabular-nums text-text leading-tight">
              {consistencyPct}%
            </div>
            <div className="text-[10px] text-text-secondary font-medium truncate">
              Consistency
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 px-2 py-1.5 rounded-xl hover:bg-surface-2/40 transition-colors">
          <Zap className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-bold font-mono tabular-nums text-text leading-tight">
              {recent7Solves}
            </div>
            <div className="text-[10px] text-text-secondary font-medium truncate">
              7-day tries
            </div>
          </div>
        </div>
      </div>

      {/* Viewport-Safe Floating Tooltip via Portal (escapes parent section CSS transforms & card overflow-hidden) */}
      {hoveredCell &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed z-50 pointer-events-none transform -translate-x-1/2 -translate-y-full -mt-2 bg-surface-elevated/95 backdrop-blur-md border border-line text-text text-xs font-mono rounded-lg px-2.5 py-1.5 shadow-elevated whitespace-nowrap"
            style={{
              left: `${Math.max(84, Math.min(typeof window !== 'undefined' ? window.innerWidth - 84 : hoveredCell.x, hoveredCell.x))}px`,
              top: `${Math.max(48, hoveredCell.y)}px`,
            }}
          >
            <span className="text-[10px] text-text-secondary block">
              {formatHeatmapTooltipDate(hoveredCell.date)}
            </span>
            <span className="font-bold text-text">
              {hoveredCell.count || 0} {hoveredCell.count === 1 ? 'attempt' : 'attempts'}
            </span>
          </div>,
          document.body
        )}
    </SpotlightCard>
  );
}
