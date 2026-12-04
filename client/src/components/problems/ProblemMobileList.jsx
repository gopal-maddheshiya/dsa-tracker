import React from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Plus, Edit2, Trash2, ArrowRight, Code2 } from 'lucide-react';
import {
  DifficultyBadge,
  StatusBadge,
  PlatformBadge,
  formatRelativeDate,
} from './ProblemBadges';
import { toSafeExternalUrl } from '../../utils/safeUrl';

/**
 * ProblemMobileList
 * Stacked card view for mobile & small tablet screens (<768px).
 * Features spacious rounded-2xl cards, semantic left-border status stripes,
 * and touch-comfortable h-9 action targets.
 */
export default function ProblemMobileList({
  problems = [],
  onLogAttempt,
  onEditProblem,
  onDeleteProblem,
  onViewLogs,
}) {
  const getCardStripeClass = (status) => {
    if (!status) return 'border-l-4 border-l-line';
    switch (status) {
      case 'solved':
        return 'border-l-4 border-l-emerald-500/80';
      case 'revisit_needed':
        return 'border-l-4 border-l-amber-500/80';
      case 'struggled':
        return 'border-l-4 border-l-rose-500/80';
      default:
        return 'border-l-4 border-l-line';
    }
  };

  return (
    <div className="space-y-3.5">
      {problems.map((problem) => {
        const latest = problem.latestAttempt;
        const stripeClass = getCardStripeClass(latest?.status);

        return (
          <div
            key={problem.id}
            className={`p-4 sm:p-5 rounded-2xl bg-surface border border-line specular-card space-y-3.5 transition-all hover:border-accent/35 ${stripeClass}`}
          >
            {/* Top row: Badges on left, Management Actions on right */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                <DifficultyBadge difficulty={problem.difficulty} />
                <PlatformBadge platform={problem.platform} />
              </div>

              {/* Utility Cluster: External Link, Edit, Delete */}
              <div className="flex items-center gap-0.5 bg-surface-2/70 p-1 rounded-xl border border-line shrink-0">
                {toSafeExternalUrl(problem.link) && (
                  <a
                    href={toSafeExternalUrl(problem.link)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-8 h-8 flex items-center justify-center text-muted hover:text-accent rounded-lg hover:bg-surface transition-all active:scale-95"
                    title="Open external problem link"
                    aria-label="Open external problem link"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => onEditProblem(problem)}
                  className="w-8 h-8 flex items-center justify-center text-muted hover:text-text rounded-lg hover:bg-surface transition-all active:scale-95"
                  title="Edit problem"
                  aria-label="Edit problem"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteProblem(problem)}
                  className="w-8 h-8 flex items-center justify-center text-muted hover:text-danger rounded-lg hover:bg-danger/15 transition-all active:scale-95"
                  title="Delete problem"
                  aria-label="Delete problem"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Problem Title */}
            <div>
              <Link
                to={`/problems/${problem.id}`}
                className="text-sm sm:text-base font-semibold text-text hover:text-accent transition-colors block line-clamp-2 leading-snug"
              >
                {problem.title}
              </Link>
            </div>

            {/* Topics */}
            {problem.topics && problem.topics.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {problem.topics.slice(0, 3).map((t) => (
                  <span
                    key={t}
                    className="px-2 py-0.5 rounded-md text-[11px] font-mono bg-surface-2 text-text-secondary border border-line"
                  >
                    {t}
                  </span>
                ))}
                {problem.topics.length > 3 && (
                  <span
                    className="px-2 py-0.5 rounded-md text-[11px] font-mono bg-surface-2 text-muted border border-line"
                    title={problem.topics.slice(3).join(', ')}
                  >
                    +{problem.topics.length - 3}
                  </span>
                )}
              </div>
            )}

            {/* Status & Last attempt bar */}
            <div className="flex items-center justify-between gap-2 flex-wrap pt-3 border-t border-line/60 text-xs">
              <div className="flex items-center gap-1.5 flex-wrap">
                <StatusBadge status={latest?.status || null} />
                {latest?.approach && (
                  <span
                    className={`inline-flex items-center gap-1 text-[9.5px] font-mono px-1.5 py-0.5 rounded border font-medium ${
                      latest.approach === 'brute_force'
                        ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25'
                        : latest.approach === 'better'
                        ? 'bg-sky-500/10 text-sky-700 dark:text-sky-400 border-sky-500/25'
                        : latest.approach === 'other'
                        ? 'bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/25'
                        : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25'
                    }`}
                  >
                    <span
                      className={`w-1 h-1 rounded-full ${
                        latest.approach === 'brute_force'
                          ? 'bg-amber-500 dark:bg-amber-400'
                          : latest.approach === 'better'
                          ? 'bg-sky-500 dark:bg-sky-400'
                          : latest.approach === 'other'
                          ? 'bg-purple-500 dark:bg-purple-400'
                          : 'bg-emerald-500 dark:bg-emerald-400'
                      }`}
                    />
                    <span className="capitalize">{latest.approach.replace('_', ' ')}</span>
                  </span>
                )}
              </div>
              <div className="text-xs font-mono text-muted">
                {latest ? `Attempted ${formatRelativeDate(latest.attemptedAt)}` : 'Not attempted'}
              </div>
            </div>

            {/* Actions footer: Spacious, full-width 3-button touch grid */}
            <div className="pt-3 border-t border-line/60 grid grid-cols-3 gap-2 w-full">
              <button
                type="button"
                onClick={() => onViewLogs?.(problem)}
                className={`h-9 inline-flex items-center gap-1.5 justify-center px-2.5 rounded-xl text-xs font-mono font-medium transition-all duration-150 active:scale-[0.98] border ${
                  latest?.code
                    ? 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-400 border-amber-500/30'
                    : latest
                    ? 'bg-surface-2 hover:bg-surface-hover text-text border-line'
                    : 'bg-surface-2/60 text-muted border-line/60 hover:text-text'
                }`}
                title={latest?.code ? 'View Java solution code & logs' : 'View practice logs'}
              >
                <Code2 className={`w-3.5 h-3.5 shrink-0 ${latest?.code ? 'text-amber-700 dark:text-amber-400' : 'text-accent'}`} />
                <span className="truncate">{latest?.code ? 'Code' : 'Logs'}</span>
              </button>

              <Link
                to={`/problems/${problem.id}`}
                className="h-9 inline-flex items-center gap-1.5 justify-center px-2.5 rounded-xl text-xs font-mono font-medium bg-surface-2 hover:bg-surface-hover text-text border border-line transition-all duration-150 active:scale-[0.98]"
                title="View problem details & history"
              >
                <span>Details</span>
                <ArrowRight className="w-3.5 h-3.5 text-muted shrink-0" />
              </Link>

              <button
                type="button"
                onClick={() => onLogAttempt(problem)}
                className="h-9 inline-flex items-center gap-1.5 justify-center px-2.5 rounded-xl text-xs font-semibold bg-accent hover:bg-accent-hover text-white transition-all duration-150 active:scale-[0.98] shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]"
                title="Log a new practice attempt"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5] shrink-0" />
                <span>Log</span>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
