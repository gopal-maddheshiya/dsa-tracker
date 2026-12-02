import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';
import { formatWeeklyDate } from '../../lib/analyticsUtils.js';
import SpotlightCard from '../common/SpotlightCard.jsx';

const TIME_RANGES = [
  { id: '30d', label: '30D', fullLabel: 'Last 30 days' },
  { id: '90d', label: '90D', fullLabel: 'Last 90 days' },
  { id: 'all', label: 'All', fullLabel: 'All time' },
];

/**
 * Custom adaptive tooltip for weekly solve velocity
 */
function TrendTooltip({ active, payload, label }) {
  if (active && payload && payload.length) {
    const item = payload[0];
    return (
      <div className="bg-surface-elevated/95 backdrop-blur-md border border-line rounded-xl px-3 py-1.5 shadow-elevated text-center font-mono pointer-events-none -translate-y-2 tabular-nums">
        <div className="text-[10px] text-text-secondary">
          Week of {formatWeeklyDate(label) || label}
        </div>
        <div className="text-text font-bold text-xs mt-0.5">
          {item.value} {item.value === 1 ? 'solve' : 'solves'}
        </div>
      </div>
    );
  }
  return null;
}

/**
 * TrendChart: Interactive weekly solve velocity chart with segmented timeframe switcher
 * and honest empty-window filtering (never falls back to out-of-window data).
 */
export default function TrendChart({
  data = [],
  loading = false,
  error = null,
  onRetry = null,
}) {
  const [timeRange, setTimeRange] = useState('all');

  // Filter data strictly within the active time window
  const filteredData = useMemo(() => {
    if (!Array.isArray(data) || data.length === 0) return [];
    if (timeRange === 'all') return data;

    const days = timeRange === '30d' ? 30 : 90;
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;

    return data.filter((item) => {
      if (!item?.date) return false;
      // Include weekly buckets whose 7-day window overlaps the cutoff
      const bucketStart = new Date(`${item.date}T00:00:00Z`).getTime();
      const bucketEnd = bucketStart + 7 * 24 * 60 * 60 * 1000;
      return !Number.isNaN(bucketEnd) && bucketEnd >= cutoff;
    });
  }, [data, timeRange]);

  const { periodSolvedTotal, avgPerWeek } = useMemo(() => {
    const total = filteredData.reduce((acc, curr) => acc + (Number(curr.count) || 0), 0);
    const avg = filteredData.length > 0 ? (total / filteredData.length).toFixed(1) : '0.0';
    return { periodSolvedTotal: total, avgPerWeek: avg };
  }, [filteredData]);

  const hasAnyData = Array.isArray(data) && data.length > 0;
  const hasWindowData = filteredData.length > 0;
  const activeRange = TIME_RANGES.find((r) => r.id === timeRange) || TIME_RANGES[2];

  return (
    <SpotlightCard
      as="article"
      spotlightColor="rgba(237, 134, 65, 0.08)"
      borderColor="rgba(237, 134, 65, 0.28)"
      className="p-4 sm:p-5 rounded-2xl specular-card h-full"
    >
      {/* Header */}
      <div className="mb-3 sm:mb-4 space-y-0.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 flex-wrap min-w-0 pt-0.5">
            <h2 className="text-sm sm:text-base font-bold text-text tracking-tight">
              Solve Trend
            </h2>
            {hasWindowData && !loading && (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold text-accent">
                <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                {periodSolvedTotal} solved
              </span>
            )}
          </div>

          {/* Instant Segmented Control */}
          <div
            role="group"
            aria-label="Solve trend timeframe"
            className="inline-flex items-center p-0.5 rounded-xl bg-surface-2/80 border border-line shrink-0"
          >
            {TIME_RANGES.map((range) => {
              const isSelected = range.id === timeRange;
              return (
                <button
                  key={range.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setTimeRange(range.id)}
                  className={`px-2.5 py-1.5 sm:py-1 rounded-lg text-[11px] font-mono font-semibold transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-surface text-text shadow-xs border border-line/80'
                      : 'text-text-secondary hover:text-text border border-transparent'
                  }`}
                >
                  {range.label}
                </button>
              );
            })}
          </div>
        </div>

        <p className="text-[11px] sm:text-xs text-text-secondary">
          Weekly solved velocity ({activeRange.fullLabel.toLowerCase()})
          {hasWindowData && !loading && (
            <span className="font-mono text-muted ml-1.5">
              · avg {avgPerWeek}/wk
            </span>
          )}
        </p>
      </div>

      {/* Main Chart Area */}
      <div className="flex-1 flex flex-col justify-center min-h-[220px]">
        {loading ? (
          <div className="h-56 w-full animate-pulse flex flex-col justify-end space-y-3 p-4">
            <div className="h-3.5 bg-surface-2 rounded w-1/4" />
            <div className="h-36 bg-surface-2/60 rounded-xl w-full" />
          </div>
        ) : error ? (
          <div className="h-56 border border-line rounded-xl flex flex-col items-center justify-center p-6 text-center bg-surface-2/20">
            <p className="text-xs text-text-secondary font-medium">
              Couldn't load solve trend
            </p>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="mt-3 px-3 py-1 rounded-lg bg-surface-2 border border-line text-xs font-mono text-accent hover:border-accent/40 transition-colors cursor-pointer"
              >
                Retry
              </button>
            )}
          </div>
        ) : !hasAnyData ? (
          <div className="h-56 border border-dashed border-line rounded-xl flex flex-col items-center justify-center p-6 text-center bg-surface-2/10">
            <p className="text-xs font-semibold text-text">No solved attempts yet</p>
            <p className="text-[11px] text-text-secondary mt-1 max-w-xs">
              Log your solved problem attempts to unlock weekly velocity tracking.
            </p>
          </div>
        ) : !hasWindowData ? (
          <div className="h-56 border border-dashed border-line rounded-xl flex flex-col items-center justify-center p-6 text-center bg-surface-2/10">
            <p className="text-xs font-semibold text-text">
              No solved attempts in {activeRange.fullLabel.toLowerCase()}
            </p>
            <p className="text-[11px] text-text-secondary mt-1">
              Switch back to full history or log a solved attempt today.
            </p>
            <button
              type="button"
              onClick={() => setTimeRange('all')}
              className="mt-3 px-3 py-1 rounded-lg bg-surface-2 border border-line text-xs font-mono font-medium text-accent hover:border-accent/40 transition-colors cursor-pointer"
            >
              Show All Time
            </button>
          </div>
        ) : (
          <div className="w-full h-56 select-none outline-none focus:outline-none focus-visible:outline-none [-webkit-tap-highlight-color:transparent]">
            <ResponsiveContainer
              width="100%"
              height="100%"
              className="outline-none focus:outline-none select-none"
            >
              <AreaChart
                data={filteredData}
                margin={{ top: 14, right: 8, left: -16, bottom: 0 }}
                tabIndex={-1}
                accessibilityLayer={false}
                style={{
                  outline: 'none',
                  userSelect: 'none',
                  WebkitTapHighlightColor: 'transparent',
                }}
              >
                <defs>
                  <linearGradient id="solveTrendGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.42} />
                    <stop offset="100%" stopColor="var(--accent)" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  stroke="var(--line)"
                  strokeDasharray="3 3"
                  vertical={false}
                  opacity={0.7}
                />
                {Number(avgPerWeek) > 0 && (
                  <ReferenceLine
                    y={Number(avgPerWeek)}
                    stroke="var(--text-secondary)"
                    strokeDasharray="4 4"
                    strokeOpacity={0.45}
                  />
                )}
                <XAxis
                  dataKey="date"
                  tickFormatter={formatWeeklyDate}
                  tick={{ fill: 'var(--text-secondary)', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                  tickLine={false}
                  axisLine={{ stroke: 'var(--line)' }}
                  minTickGap={22}
                  interval="preserveStartEnd"
                />
                <YAxis
                  width={36}
                  allowDecimals={false}
                  tick={{ fill: 'var(--text-secondary)', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  content={<TrendTooltip />}
                  wrapperStyle={{ outline: 'none', pointerEvents: 'none', zIndex: 30 }}
                />
                <Area
                  type="monotone"
                  dataKey="count"
                  stroke="var(--accent)"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#solveTrendGradient)"
                  dot={{
                    fill: 'var(--accent)',
                    r: 3.5,
                    stroke: 'var(--surface)',
                    strokeWidth: 1.75,
                  }}
                  activeDot={{
                    fill: 'var(--surface)',
                    stroke: 'var(--accent)',
                    strokeWidth: 3,
                    r: 6,
                  }}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </SpotlightCard>
  );
}
