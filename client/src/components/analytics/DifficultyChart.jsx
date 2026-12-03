import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import SpotlightCard from '../common/SpotlightCard.jsx';
import { DonutSkeleton } from '../common/SkeletonLoader.jsx';

const DIFFICULTY_CONFIG = {
  easy: {
    label: 'Easy',
    color: '#10b981',
    hoverColor: '#34d399',
    glowColor: 'rgba(16, 185, 129, 0.45)',
    fillClass: 'bg-[#10b981]',
    textClass: 'text-emerald-600 dark:text-emerald-400',
    dotGlow: 'shadow-[0_0_8px_rgba(52,211,153,0.6)]',
  },
  medium: {
    label: 'Medium',
    color: '#f59e0b',
    hoverColor: '#fbbf24',
    glowColor: 'rgba(245, 158, 11, 0.45)',
    fillClass: 'bg-[#f59e0b]',
    textClass: 'text-amber-600 dark:text-amber-400',
    dotGlow: 'shadow-[0_0_8px_rgba(251,191,36,0.6)]',
  },
  hard: {
    label: 'Hard',
    color: '#ef4444',
    hoverColor: '#f87171',
    glowColor: 'rgba(239, 68, 68, 0.45)',
    fillClass: 'bg-[#ef4444]',
    textClass: 'text-rose-600 dark:text-rose-400',
    dotGlow: 'shadow-[0_0_8px_rgba(251,113,133,0.6)]',
  },
};

/**
 * DifficultyChart: Interactive SVG Donut Chart showing tracked problem distribution across tiers.
 * Features clickable donut segments and legend links with bidirectional hover sync.
 */
export default function DifficultyChart({
  breakdown = [],
  totalProblems = 0,
  loading = false,
  error = null,
  onRetry = null,
}) {
  const [hoveredTier, setHoveredTier] = useState(null);
  const navigate = useNavigate();

  // Normalize difficulty breakdown from backend summary
  const diffMap = { easy: 0, medium: 0, hard: 0 };
  if (Array.isArray(breakdown)) {
    breakdown.forEach((item) => {
      const k = (item.difficulty || '').toLowerCase();
      if (diffMap[k] !== undefined) {
        diffMap[k] = Number(item.count) || 0;
      }
    });
  }

  const effectiveTotal =
    totalProblems > 0
      ? totalProblems
      : diffMap.easy + diffMap.medium + diffMap.hard;

  const rows = [
    {
      key: 'easy',
      ...DIFFICULTY_CONFIG.easy,
      count: diffMap.easy,
      pct: effectiveTotal > 0 ? Math.round((diffMap.easy / effectiveTotal) * 100) : 0,
    },
    {
      key: 'medium',
      ...DIFFICULTY_CONFIG.medium,
      count: diffMap.medium,
      pct: effectiveTotal > 0 ? Math.round((diffMap.medium / effectiveTotal) * 100) : 0,
    },
    {
      key: 'hard',
      ...DIFFICULTY_CONFIG.hard,
      count: diffMap.hard,
      pct: effectiveTotal > 0 ? Math.round((diffMap.hard / effectiveTotal) * 100) : 0,
    },
  ];

  // SVG Ring Geometry Calculation (Zero Overlap, preserves tiny non-zero tiers)
  const R = 58;
  const C = 2 * Math.PI * R;
  const nonZeroTiers = rows.filter((r) => r.count > 0);
  const gap = nonZeroTiers.length > 1 ? 3.5 : 0;
  const minArc = nonZeroTiers.length > 1 ? 4 : C;

  let cumulativeOffset = 0;
  const segments = rows.map((row) => {
    if (effectiveTotal === 0 || row.count === 0) {
      return { ...row, visibleLen: 0, dashOffset: 0, C };
    }
    const rawLen = (row.count / effectiveTotal) * C;
    const visibleLen =
      nonZeroTiers.length === 1
        ? C
        : Math.max(minArc, rawLen - gap);
    const dashOffset = -cumulativeOffset;
    cumulativeOffset += rawLen;
    return {
      ...row,
      visibleLen,
      dashOffset,
      C,
    };
  });

  const activeRow = hoveredTier ? rows.find((r) => r.key === hoveredTier) : null;

  return (
    <SpotlightCard
      as="article"
      spotlightColor="rgba(245, 158, 11, 0.08)"
      borderColor="rgba(245, 158, 11, 0.28)"
      className="p-4 sm:p-5 rounded-2xl specular-card h-full"
      contentClassName="card-container"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-3 sm:mb-4">
        <div className="min-w-0">
          <h2 className="text-sm sm:text-base font-bold text-text tracking-tight">
            Difficulty Breakdown
          </h2>
          <p className="text-[11px] sm:text-xs text-text-secondary mt-0.5">
            Tracked problems by tier (click to filter)
          </p>
        </div>

        <Link
          to="/problems"
          className="text-[10px] font-mono text-text-secondary hover:text-accent bg-surface-2 px-2.5 py-1 rounded-full border border-line hover:border-accent/40 transition-colors shrink-0"
        >
          {effectiveTotal} Total
        </Link>
      </div>

      {loading ? (
        <DonutSkeleton />
      ) : error ? (
        <div className="flex-1 min-h-[190px] border border-line rounded-xl flex flex-col items-center justify-center p-6 text-center bg-surface-2/20">
          <p className="text-xs text-text-secondary">Failed to load difficulty breakdown</p>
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
      ) : effectiveTotal === 0 ? (
        <div className="flex-1 min-h-[190px] border border-dashed border-line rounded-xl flex flex-col items-center justify-center p-6 text-center space-y-1 bg-surface-2/10">
          <p className="text-xs font-semibold text-text">No problems tracked yet</p>
          <p className="text-[11px] text-text-secondary">Add problems to inspect your Easy / Medium / Hard balance</p>
        </div>
      ) : (
        /* Donut + Interactive Tier Legend (side-by-side on mobile & wide cards) */
        <div className="difficulty-body py-1 sm:py-2 flex-1">
          {/* Interactive SVG Donut Chart */}
          <div className="relative w-[108px] h-[108px] sm:w-36 sm:h-36 xl:w-40 xl:h-40 shrink-0 flex items-center justify-center">
            <svg
              className="w-full h-full -rotate-90 transform overflow-visible"
              viewBox="0 0 160 160"
              role="img"
              aria-label={`Difficulty breakdown across ${effectiveTotal} tracked problems`}
            >
              {/* Track Ring */}
              <circle
                cx="80"
                cy="80"
                r={R}
                stroke="var(--line)"
                strokeWidth="13"
                fill="transparent"
                opacity="0.55"
              />

              {/* Clickable Segments */}
              {segments.map((seg) => {
                if (seg.visibleLen <= 0) return null;
                const isHovered = hoveredTier === seg.key;
                const isMuted = hoveredTier && !isHovered;

                return (
                  <circle
                    key={seg.key}
                    cx="80"
                    cy="80"
                    r={R}
                    role="button"
                    tabIndex={0}
                    aria-label={`${seg.label}: ${seg.count} problems (${seg.pct}%), click to filter`}
                    stroke={isHovered ? seg.hoverColor : seg.color}
                    strokeWidth={isHovered ? 16 : 13}
                    strokeDasharray={`${seg.visibleLen} ${seg.C - seg.visibleLen}`}
                    strokeDashoffset={seg.dashOffset}
                    strokeLinecap="butt"
                    fill="transparent"
                    className="focus:outline-none"
                    style={{
                      transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                      filter: isHovered ? `drop-shadow(0 0 8px ${seg.glowColor})` : 'none',
                      cursor: 'pointer',
                    }}
                    opacity={isMuted ? 0.35 : 1}
                    onMouseEnter={() => setHoveredTier(seg.key)}
                    onMouseLeave={() => setHoveredTier(null)}
                    onFocus={() => setHoveredTier(seg.key)}
                    onBlur={() => setHoveredTier(null)}
                    onClick={() => navigate(`/problems?difficulty=${seg.key}`)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        navigate(`/problems?difficulty=${seg.key}`);
                      }
                    }}
                  />
                );
              })}
            </svg>

            {/* Center HUD */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none select-none text-center px-2">
              <span
                className={`text-xl sm:text-2xl xl:text-3xl font-bold font-mono tracking-tight transition-colors duration-200 leading-none tabular-nums ${
                  activeRow ? activeRow.textClass : 'text-text'
                }`}
              >
                {activeRow ? activeRow.count : effectiveTotal}
              </span>
              <span className="text-[8.5px] sm:text-[10px] font-mono uppercase tracking-wider text-muted mt-0.5 sm:mt-1 font-medium truncate max-w-[66px] sm:max-w-[96px]">
                {activeRow ? `${activeRow.label} ${activeRow.pct}%` : 'Problems'}
              </span>
            </div>
          </div>

          {/* Interactive Legend Rows */}
          <div className="difficulty-legend space-y-1 sm:space-y-2">
            {rows.map((row) => {
              const isHovered = hoveredTier === row.key;
              const isMuted = hoveredTier && !isHovered;

              return (
                <Link
                  key={row.key}
                  to={`/problems?difficulty=${row.key}`}
                  onMouseEnter={() => setHoveredTier(row.key)}
                  onMouseLeave={() => setHoveredTier(null)}
                  onFocus={() => setHoveredTier(row.key)}
                  onBlur={() => setHoveredTier(null)}
                  className={`flex flex-col gap-1 sm:gap-1.5 px-2 py-1.5 sm:px-3 sm:py-2 rounded-xl border transition-all duration-200 group ${
                    isHovered
                      ? 'bg-surface-2/80 border-line/70 shadow-xs'
                      : 'border-transparent hover:bg-surface-2/50'
                  } ${isMuted ? 'opacity-45' : 'opacity-100'}`}
                  title={`Filter ${row.label} problems (${row.count} tracked)`}
                >
                  <div className="flex items-center justify-between text-[11px] sm:text-xs gap-1.5 sm:gap-2">
                    <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${row.fillClass} ${
                          isHovered ? row.dotGlow : ''
                        }`}
                      />
                      <span className="font-semibold text-text group-hover:text-accent transition-colors truncate">
                        {row.label}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 sm:gap-2 font-mono text-[11px] tabular-nums shrink-0">
                      <span className="text-text-secondary">
                        {row.count}
                      </span>
                      <span className={`font-bold ${isHovered ? row.textClass : 'text-text'}`}>
                        {row.pct}%
                      </span>
                      <ArrowRight className="hidden sm:block w-3 h-3 text-muted opacity-0 group-hover:opacity-100 group-hover:text-accent transition-all -ml-1" />
                    </div>
                  </div>

                  {/* Micro Progress Bar */}
                  <div className="w-full h-1.5 rounded-full bg-surface-2 overflow-hidden border border-line-subtle/50">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${row.fillClass}`}
                      style={{ width: `${row.count > 0 ? Math.max(4, row.pct) : 0}%` }}
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </SpotlightCard>
  );
}
