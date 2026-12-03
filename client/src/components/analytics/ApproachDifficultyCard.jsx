import React from 'react';
import { Link } from 'react-router-dom';
import { Gauge, Code2, ArrowUpRight } from 'lucide-react';

const DIFFICULTY_CONFIG = [
  {
    key: 'Easy',
    barColor: 'bg-emerald-500',
    dotColor: 'bg-emerald-500',
    textColor: 'text-emerald-700 dark:text-emerald-400',
    route: '/problems?difficulty=easy',
  },
  {
    key: 'Medium',
    barColor: 'bg-amber-500',
    dotColor: 'bg-amber-500',
    textColor: 'text-amber-700 dark:text-amber-400',
    route: '/problems?difficulty=medium',
  },
  {
    key: 'Hard',
    barColor: 'bg-rose-500',
    dotColor: 'bg-rose-500',
    textColor: 'text-rose-700 dark:text-rose-400',
    route: '/problems?difficulty=hard',
  },
];

const APPROACH_ITEMS = [
  { key: 'optimal', label: 'Optimal', barColor: 'bg-emerald-500', textColor: 'text-emerald-700 dark:text-emerald-400' },
  { key: 'better', label: 'Better', barColor: 'bg-sky-500', textColor: 'text-sky-700 dark:text-sky-400' },
  { key: 'brute_force', label: 'Brute Force', barColor: 'bg-amber-500', textColor: 'text-amber-700 dark:text-amber-400' },
  { key: 'other', label: 'Other', barColor: 'bg-purple-500', textColor: 'text-purple-700 dark:text-purple-400' },
];

/**
 * ApproachDifficultyCard
 * Unified card combining Difficulty Solve Progress + Speed vs Interview Target
 * with Solution Approach Quality breakdown (Optimal / Better / Brute Force / Other).
 */
export default function ApproachDifficultyCard({
  difficultyBreakdown = null,
  timeByDifficulty = null,
  approachBreakdown = null,
}) {
  const totalCoded = approachBreakdown?.totalCoded || 0;

  return (
    <div className="p-5 sm:p-6 rounded-2xl specular-card space-y-5 flex flex-col justify-between">
      {/* Top: Difficulty Coverage & Pacing */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-text">
              Difficulty Readiness & Speed
            </h3>
            <p className="text-xs text-text-secondary">
              Problems solved vs tracked, paired with average solve time targets.
            </p>
          </div>
          <Gauge className="w-4 h-4 text-muted shrink-0" />
        </div>

        <div className="space-y-3 pt-1">
          {DIFFICULTY_CONFIG.map((cfg) => {
            const tierData = difficultyBreakdown?.[cfg.key] || {};
            const tracked = tierData.tracked ?? 0;
            const solved = tierData.solved ?? 0;
            const avgMins = tierData.avgMinutes ?? timeByDifficulty?.[cfg.key] ?? 0;
            const targetMins =
              tierData.targetMinutes ?? (cfg.key === 'Easy' ? 15 : cfg.key === 'Medium' ? 30 : 50);

            const completionPct = tracked > 0 ? Math.round((solved / tracked) * 100) : 0;
            const speedBadge =
              avgMins <= 0
                ? { label: 'No timed data', cls: 'text-muted bg-surface-2 border-line' }
                : avgMins <= targetMins
                ? {
                    label: `${avgMins}m · On Pace`,
                    cls: 'text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
                  }
                : {
                    label: `${avgMins}m · Target ≤${targetMins}m`,
                    cls: 'text-amber-700 dark:text-amber-400 bg-amber-500/10 border-amber-500/20',
                  };

            return (
              <Link
                key={cfg.key}
                to={cfg.route}
                className="block p-2.5 -mx-2.5 rounded-xl hover:bg-surface-2/60 transition-colors group"
              >
                <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`w-2 h-2 rounded-full shrink-0 ${cfg.dotColor}`} />
                    <span className="font-semibold text-text group-hover:text-accent transition-colors">
                      {cfg.key}
                    </span>
                    <span className="text-[11px] font-mono text-text-secondary tabular-nums">
                      {solved}/{tracked} solved
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-medium border ${speedBadge.cls}`}
                    >
                      {speedBadge.label}
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-muted opacity-0 group-hover:opacity-100 transition-opacity hidden sm:inline" />
                  </div>
                </div>

                <div className="h-2 rounded-full bg-surface-2 overflow-hidden border border-line/50">
                  <div
                    data-gsap-bar-x
                    className={`h-full ${cfg.barColor} rounded-full transition-all duration-500`}
                    style={{ width: `${solved > 0 ? Math.max(4, completionPct) : 0}%` }}
                  />
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Bottom: Solution Approach Quality */}
      <div className="pt-4 border-t border-line/70 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Code2 className="w-3.5 h-3.5 text-accent shrink-0" />
            <span className="text-xs font-bold text-text">Solution Approach Quality</span>
          </div>
          <span className="text-[11px] font-mono text-muted">
            {totalCoded} coded {totalCoded === 1 ? 'log' : 'logs'}
          </span>
        </div>

        {totalCoded > 0 ? (
          <>
            {/* Stacked Segmented Bar */}
            <div className="h-2.5 w-full rounded-full bg-surface-2 overflow-hidden flex border border-line/50">
              {APPROACH_ITEMS.map((item) => {
                const count = approachBreakdown?.[item.key] || 0;
                if (count <= 0) return null;
                const widthPct = (count / totalCoded) * 100;
                return (
                  <div
                    key={item.key}
                    title={`${item.label}: ${count}`}
                    className={`${item.barColor} h-full transition-all duration-500`}
                    style={{ width: `${widthPct}%` }}
                  />
                );
              })}
            </div>

            {/* Clean Legend Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {APPROACH_ITEMS.map((item) => {
                const count = approachBreakdown?.[item.key] || 0;
                const pct = Math.round((count / totalCoded) * 100);
                return (
                  <div
                    key={item.key}
                    className="px-2.5 py-1.5 rounded-lg bg-surface-2/60 border border-line/70 flex items-center justify-between gap-1.5 text-[11px]"
                  >
                    <span className="flex items-center gap-1.5 text-text-secondary truncate">
                      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${item.barColor}`} />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span className={`font-mono font-bold tabular-nums shrink-0 ${item.textColor}`}>
                      {pct}%
                    </span>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <p className="text-[11px] text-muted leading-relaxed bg-surface-2/50 border border-line/60 rounded-xl px-3 py-2.5">
            Tag your code as Optimal, Better, or Brute Force inside any Practice Log to track complexity maturity.
          </p>
        )}
      </div>
    </div>
  );
}
