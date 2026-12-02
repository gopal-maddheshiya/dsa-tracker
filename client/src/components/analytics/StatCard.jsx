import React from 'react';
import { Link } from 'react-router-dom';
import {
  Code2,
  Terminal,
  CheckCheck,
  Target,
  Clock,
  X,
  TrendingUp,
  ArrowUpRight,
} from 'lucide-react';
import SpotlightCard from '../common/SpotlightCard.jsx';

/**
 * StatCard: Interactive KPI metric tile with bidirectional Light/Dark typography,
 * optional navigation target, and optional proportional progress bar.
 */
export default function StatCard({
  label,
  value,
  context,
  subtext,
  badgeType = 'default',
  to = null,
  progress = null,
  loading = false,
  error = null,
  onRetry = null,
}) {
  if (loading) {
    return (
      <div className="p-3.5 sm:p-4 rounded-2xl specular-card flex flex-col justify-between min-h-[86px] sm:min-h-[96px] animate-pulse">
        <div className="flex items-center justify-between">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-surface-2 shrink-0" />
          <div className="h-6 w-12 bg-surface-2 rounded" />
        </div>
        <div className="flex items-center justify-between mt-3 pt-1.5 border-t border-line/30">
          <div className="h-2.5 w-20 bg-surface-2 rounded" />
          <div className="h-2.5 w-12 bg-surface-2 rounded hidden sm:block" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-3.5 sm:p-4 rounded-2xl specular-card flex flex-col justify-between min-h-[86px] sm:min-h-[96px]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] sm:text-xs font-medium text-text-secondary block truncate">
            {label}
          </span>
          <span className="text-[10px] font-mono tabular-nums text-rose-600 dark:text-rose-400 bg-rose-500/10 px-1.5 py-0.5 rounded-full border border-rose-500/20 shrink-0">
            Error
          </span>
        </div>
        <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-line/30 text-[11px] text-muted">
          <span>Failed to load</span>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="text-[11px] text-accent hover:underline font-mono tabular-nums cursor-pointer font-medium"
            >
              Retry
            </button>
          )}
        </div>
      </div>
    );
  }

  // Semantic visual identity per KPI type with accessible Light & Dark mode tokens
  const cardConfig = {
    tracked: {
      iconBg: 'bg-gradient-to-br from-[#f97316] to-[#ea580c] text-white ring-1 ring-white/20 shadow-xs',
      Icon: Code2,
      subtextColor: 'text-orange-600 dark:text-[#ed8641]',
      barColor: 'bg-[#ed8641]',
      hasTrend: false,
      spotlightColor: 'rgba(237, 134, 65, 0.12)',
      borderColor: 'rgba(237, 134, 65, 0.38)',
    },
    attempts: {
      iconBg: 'bg-gradient-to-br from-[#06b6d4] to-[#0891b2] text-white ring-1 ring-white/20 shadow-xs',
      Icon: Terminal,
      subtextColor: 'text-cyan-700 dark:text-[#5ebdbc]',
      barColor: 'bg-[#0891b2] dark:bg-[#5ebdbc]',
      hasTrend: true,
      spotlightColor: 'rgba(94, 189, 188, 0.12)',
      borderColor: 'rgba(94, 189, 188, 0.38)',
    },
    total: {
      iconBg: 'bg-gradient-to-br from-[#f97316] to-[#ea580c] text-white ring-1 ring-white/20 shadow-xs',
      Icon: Code2,
      subtextColor: 'text-orange-600 dark:text-[#ed8641]',
      barColor: 'bg-[#ed8641]',
      hasTrend: false,
      spotlightColor: 'rgba(237, 134, 65, 0.12)',
      borderColor: 'rgba(237, 134, 65, 0.38)',
    },
    solved: {
      iconBg: 'bg-gradient-to-br from-[#10b981] to-[#059669] text-white ring-1 ring-white/20 shadow-xs',
      Icon: CheckCheck,
      subtextColor: 'text-emerald-600 dark:text-emerald-400',
      barColor: 'bg-emerald-500',
      hasTrend: false,
      spotlightColor: 'rgba(16, 185, 129, 0.12)',
      borderColor: 'rgba(16, 185, 129, 0.38)',
    },
    success: {
      iconBg: 'bg-gradient-to-br from-[#f43f5e] to-[#e11d48] text-white ring-1 ring-white/20 shadow-xs',
      Icon: Target,
      subtextColor: 'text-rose-600 dark:text-rose-400',
      barColor: 'bg-gradient-to-r from-rose-500 to-orange-500',
      hasTrend: false,
      spotlightColor: 'rgba(225, 29, 72, 0.12)',
      borderColor: 'rgba(225, 29, 72, 0.38)',
    },
    inprogress: {
      iconBg: 'bg-gradient-to-br from-[#f59e0b] to-[#d97706] text-white ring-1 ring-white/20 shadow-xs',
      Icon: Clock,
      subtextColor: 'text-amber-600 dark:text-amber-400',
      barColor: 'bg-amber-500',
      hasTrend: false,
      spotlightColor: 'rgba(245, 158, 11, 0.12)',
      borderColor: 'rgba(245, 158, 11, 0.38)',
    },
    notsolved: {
      iconBg: 'bg-gradient-to-br from-[#ef4444] to-[#dc2626] text-white ring-1 ring-white/20 shadow-xs',
      Icon: X,
      subtextColor: 'text-rose-600 dark:text-rose-400',
      barColor: 'bg-rose-500',
      hasTrend: false,
      spotlightColor: 'rgba(239, 68, 68, 0.12)',
      borderColor: 'rgba(239, 68, 68, 0.38)',
    },
    default: {
      iconBg: 'bg-gradient-to-br from-[#10b981] to-[#059669] text-white ring-1 ring-white/20 shadow-xs',
      Icon: CheckCheck,
      subtextColor: 'text-emerald-600 dark:text-emerald-400',
      barColor: 'bg-emerald-500',
      hasTrend: false,
      spotlightColor: 'rgba(16, 185, 129, 0.12)',
      borderColor: 'rgba(16, 185, 129, 0.38)',
    },
  };

  const style = cardConfig[badgeType] || cardConfig.default;
  const ActiveIcon = style.Icon;
  const displaySubtext = subtext || context;
  const clampedProgress =
    typeof progress === 'number' && !Number.isNaN(progress)
      ? Math.max(0, Math.min(100, progress))
      : null;

  return (
    <SpotlightCard
      as={to ? Link : 'article'}
      to={to || undefined}
      aria-label={to ? `${label}: ${value ?? '—'}` : undefined}
      spotlightColor={style.spotlightColor}
      borderColor={style.borderColor}
      className={`p-3.5 sm:p-4 rounded-2xl specular-card specular-card-hover group min-h-[86px] sm:min-h-[96px] ${
        to ? 'cursor-pointer hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-accent block' : ''
      }`}
    >
      {/* Top Row: Icon on left, Metric Value on right */}
      <div className="flex items-center justify-between gap-2">
        <div
          className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${style.iconBg}`}
        >
          <ActiveIcon className="w-4 h-4 stroke-[2.2]" />
        </div>

        <div className="flex items-start gap-1">
          <div className="text-xl sm:text-2xl font-mono font-extrabold tracking-tight text-text dark:text-transparent dark:bg-gradient-to-b dark:from-white dark:via-white dark:to-white/75 dark:bg-clip-text leading-none tabular-nums text-right">
            {value !== undefined && value !== null ? value : '—'}
          </div>
          {to && (
            <ArrowUpRight className="w-3.5 h-3.5 text-muted opacity-0 group-hover:opacity-100 group-hover:text-accent transition-all duration-200 -mt-0.5 hidden sm:block shrink-0" />
          )}
        </div>
      </div>

      {/* Bottom Row: Label full width on mobile & compact laptops, horizontal split on wide desktop */}
      <div className="mt-2.5 pt-1.5 border-t border-line/40 space-y-1.5">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-0.5 xl:gap-2">
          <span className="text-[11px] sm:text-xs font-medium text-text-secondary group-hover:text-text transition-colors truncate">
            {label}
          </span>
          {displaySubtext && (
            <div
              className={`hidden sm:flex text-[10px] xl:text-[11px] font-mono tabular-nums font-semibold items-center gap-1 shrink-0 ${style.subtextColor}`}
            >
              {style.hasTrend && <TrendingUp className="w-3 h-3 shrink-0" />}
              <span>{displaySubtext}</span>
            </div>
          )}
        </div>

        {/* Optional metric meter (e.g., Success Rate visual progress bar) */}
        {clampedProgress !== null && (
          <div
            className="w-full h-1 rounded-full bg-surface-2 overflow-hidden"
            aria-hidden="true"
          >
            <div
              className={`h-full rounded-full transition-all duration-500 ${style.barColor}`}
              style={{ width: `${Math.max(clampedProgress > 0 ? 4 : 0, clampedProgress)}%` }}
            />
          </div>
        )}
      </div>
    </SpotlightCard>
  );
}
