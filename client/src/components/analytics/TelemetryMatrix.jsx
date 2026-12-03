import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import SpotlightCard from '../common/SpotlightCard.jsx';

/**
 * Build SVG polyline points + polygon area path for compact live sparklines.
 */
export function buildSparklinePoints(values = [], width = 56, height = 22) {
  if (!Array.isArray(values) || values.length < 2) return null;
  const nums = values.map((v) => Math.max(0, Number(v) || 0));
  const min = Math.min(...nums);
  const max = Math.max(...nums);
  const span = max - min || 1;
  const padY = 3;
  const usableH = height - padY * 2;

  const coords = nums.map((v, idx) => {
    const x = (idx / (nums.length - 1)) * width;
    const y = padY + usableH - ((v - min) / span) * usableH;
    return [Number(x.toFixed(1)), Number(y.toFixed(1))];
  });

  const linePoints = coords.map(([x, y]) => `${x},${y}`).join(' ');
  const areaPoints = `0,${height} ${linePoints} ${width},${height}`;
  return { linePoints, areaPoints };
}

function MiniSparkline({ values = [], color = 'var(--accent)', id = 'spark' }) {
  const geom = useMemo(() => buildSparklinePoints(values), [values]);
  if (!geom) return null;

  return (
    <svg
      width="56"
      height="22"
      viewBox="0 0 56 22"
      className="w-9 h-4 sm:w-12 sm:h-5 xl:w-14 xl:h-[22px] shrink-0 overflow-visible opacity-90"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`grad-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.35" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={geom.areaPoints} fill={`url(#grad-${id})`} />
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={geom.linePoints}
      />
    </svg>
  );
}

/**
 * TelemetryMatrix: Unified 2x2 hairline-divided core metrics card.
 * Replaces 4 separate boxed KPI cards to eliminate border fatigue while keeping every quadrant interactive.
 */
export default function TelemetryMatrix({
  totalProblems = 0,
  totalAttempted = 0,
  totalSolved = 0,
  successRate = '0.0',
  successRateNum = 0,
  diffMixSubtext = 'No problems yet',
  recent7Attempts = 0,
  firstTryAccuracyPct = null,
  avgSolveTimeMinutes = null,
  trendData = [],
  attemptTrendData = null,
  loading = false,
  error = null,
  onRetry = null,
}) {
  const solvedSparkValues = useMemo(() => {
    if (!Array.isArray(trendData) || trendData.length === 0) return [];
    return trendData.slice(-8).map((d) => Number(d?.count) || 0);
  }, [trendData]);

  const attemptSparkValues = useMemo(() => {
    const source = Array.isArray(attemptTrendData) && attemptTrendData.length > 0
      ? attemptTrendData
      : trendData;
    if (!Array.isArray(source) || source.length === 0) return [];
    return source.slice(-8).map((d) => Number(d?.count) || 0);
  }, [attemptTrendData, trendData]);

  if (loading) {
    return (
      <div className="rounded-2xl specular-card h-full grid grid-cols-2 grid-rows-2 lg:grid-cols-4 lg:grid-rows-1 xl:grid-cols-2 xl:grid-rows-2 animate-pulse min-h-[212px] lg:min-h-[120px] xl:min-h-[212px]">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className={`p-4 xl:p-5 flex flex-col justify-between border-line/50 ${
              i === 0 ? 'border-b lg:border-b-0 xl:border-b border-r' : ''
            } ${i === 1 ? 'border-b lg:border-b-0 xl:border-b lg:border-r xl:border-r-0' : ''} ${
              i === 2 ? 'border-r' : ''
            }`}
          >
            <div className="h-3 w-20 bg-surface-2 rounded" />
            <div className="h-7 w-14 bg-surface-2 rounded my-2" />
            <div className="h-2.5 w-16 bg-surface-2 rounded" />
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 rounded-2xl specular-card h-full flex flex-col items-center justify-center text-center min-h-[212px]">
        <p className="text-xs text-text-secondary">Failed to load core telemetry</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-2.5 px-3 py-1 rounded-lg bg-surface-2 border border-line text-xs font-mono text-accent hover:border-accent/40 cursor-pointer"
          >
            Retry
          </button>
        )}
      </div>
    );
  }

  const solvedSubtext =
    typeof firstTryAccuracyPct === 'number' && totalAttempted > 0
      ? `${firstTryAccuracyPct}% first-try`
      : totalProblems > 0
        ? `${(totalSolved / totalProblems).toFixed(1)}/problem`
        : 'No solves yet';

  const attemptsSubtext =
    typeof avgSolveTimeMinutes === 'number' && avgSolveTimeMinutes > 0
      ? `~${avgSolveTimeMinutes}m avg · +${recent7Attempts} 7d`
      : `+${recent7Attempts} this week`;

  return (
    <SpotlightCard
      as="article"
      spotlightColor="rgba(237, 134, 65, 0.08)"
      borderColor="rgba(237, 134, 65, 0.28)"
      className="rounded-2xl specular-card h-full"
    >
      <div className="grid grid-cols-2 grid-rows-2 lg:grid-cols-4 lg:grid-rows-1 xl:grid-cols-2 xl:grid-rows-2 flex-1 h-full">
        {/* Q1: Tracked Problems */}
        <Link
          to="/problems"
          className="p-3.5 sm:p-4 xl:p-5 border-b lg:border-b-0 xl:border-b border-r border-line/50 hover:bg-surface-2/40 transition-colors flex flex-col justify-between group focus:outline-none min-w-0"
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] sm:text-xs font-medium text-text-secondary group-hover:text-text transition-colors truncate">
              Tracked Problems
            </span>
            <ArrowUpRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-muted/70 sm:text-muted sm:opacity-0 sm:group-hover:opacity-100 group-hover:text-accent transition-all shrink-0" />
          </div>

          <div className="text-2xl sm:text-[28px] font-mono font-extrabold tracking-tight text-text dark:text-transparent dark:bg-gradient-to-b dark:from-white dark:via-white dark:to-white/75 dark:bg-clip-text tabular-nums leading-tight my-1">
            {totalProblems}
          </div>

          <div className="text-[10px] sm:text-[11px] font-mono text-orange-600 dark:text-[#ed8641] font-medium truncate">
            {diffMixSubtext}
          </div>
        </Link>

        {/* Q2: Practice Attempts (+ Micro Sparkline) */}
        <Link
          to="/analytics"
          className="p-3.5 sm:p-4 xl:p-5 border-b lg:border-b-0 xl:border-b lg:border-r xl:border-r-0 border-line/50 hover:bg-surface-2/40 transition-colors flex flex-col justify-between group focus:outline-none min-w-0"
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] sm:text-xs font-medium text-text-secondary group-hover:text-text transition-colors truncate">
              Practice Attempts
            </span>
            <ArrowUpRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-muted/70 sm:text-muted sm:opacity-0 sm:group-hover:opacity-100 group-hover:text-accent transition-all shrink-0" />
          </div>

          <div className="flex items-end justify-between gap-1.5 sm:gap-2 my-1">
            <span className="text-2xl sm:text-[28px] font-mono font-extrabold tracking-tight text-text dark:text-transparent dark:bg-gradient-to-b dark:from-white dark:via-white dark:to-white/75 dark:bg-clip-text tabular-nums leading-tight">
              {totalAttempted}
            </span>
            <div className="block pb-0.5 shrink-0">
              <MiniSparkline values={attemptSparkValues} color="var(--accent-secondary)" id="attempts" />
            </div>
          </div>

          <div className="text-[10px] sm:text-[11px] font-mono text-cyan-700 dark:text-[#5ebdbc] font-medium truncate">
            {attemptsSubtext}
          </div>
        </Link>

        {/* Q3: Solved Attempts */}
        <Link
          to="/problems?status=solved"
          className="p-3.5 sm:p-4 xl:p-5 border-r border-line/50 hover:bg-surface-2/40 transition-colors flex flex-col justify-between group focus:outline-none min-w-0"
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] sm:text-xs font-medium text-text-secondary group-hover:text-text transition-colors truncate">
              Solved Attempts
            </span>
            <ArrowUpRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-muted/70 sm:text-muted sm:opacity-0 sm:group-hover:opacity-100 group-hover:text-accent transition-all shrink-0" />
          </div>

          <div className="flex items-end justify-between gap-1.5 sm:gap-2 my-1">
            <span className="text-2xl sm:text-[28px] font-mono font-extrabold tracking-tight text-text dark:text-transparent dark:bg-gradient-to-b dark:from-white dark:via-white dark:to-white/75 dark:bg-clip-text tabular-nums leading-tight">
              {totalSolved}
            </span>
            <div className="block pb-0.5 shrink-0">
              <MiniSparkline values={solvedSparkValues} color="var(--easy)" id="solved" />
            </div>
          </div>

          <div className="text-[10px] sm:text-[11px] font-mono text-emerald-700 dark:text-emerald-400 font-medium truncate">
            {solvedSubtext}
          </div>
        </Link>

        {/* Q4: Success Rate (+ Clean Fill Meter) */}
        <Link
          to="/analytics"
          className="p-3.5 sm:p-4 xl:p-5 hover:bg-surface-2/40 transition-colors flex flex-col justify-between group focus:outline-none min-w-0"
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] sm:text-xs font-medium text-text-secondary group-hover:text-text transition-colors truncate">
              Success Rate
            </span>
            <ArrowUpRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-muted/70 sm:text-muted sm:opacity-0 sm:group-hover:opacity-100 group-hover:text-accent transition-all shrink-0" />
          </div>

          <div className="text-2xl sm:text-[28px] font-mono font-extrabold tracking-tight text-text dark:text-transparent dark:bg-gradient-to-b dark:from-white dark:via-white dark:to-white/75 dark:bg-clip-text tabular-nums leading-tight my-1">
            {successRate}%
          </div>

          <div className="space-y-1">
            <div className="w-full h-1 rounded-full bg-surface-2 overflow-hidden" aria-hidden="true">
              <div
                className="h-full rounded-full bg-gradient-to-r from-rose-500 to-accent transition-all duration-500"
                style={{ width: `${successRateNum > 0 ? Math.max(4, Math.min(100, successRateNum)) : 0}%` }}
              />
            </div>
            <div className="text-[10px] sm:text-[11px] font-mono text-rose-600 dark:text-rose-400 font-medium truncate">
              {totalAttempted > 0 ? `${totalSolved} / ${totalAttempted} passed` : 'No attempts'}
            </div>
          </div>
        </Link>
      </div>
    </SpotlightCard>
  );
}
