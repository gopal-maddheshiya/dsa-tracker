import React from 'react';
import { Play, Pause, RotateCcw, CheckCircle2, X, ExternalLink, Timer } from 'lucide-react';
import { DifficultyBadge } from '../problems/ProblemBadges.jsx';
import {
  formatElapsedClock,
  getTargetMinutesForDifficulty,
} from '../../lib/revisionUtils.js';
import { toSafeExternalUrl } from '../../utils/safeUrl';

export { formatElapsedClock, getTargetMinutesForDifficulty };

/**
 * FocusTimerBar: Active revision drill stopwatch with difficulty pace tracking.
 * On Finish, hands off elapsed minutes directly to AttemptFormModal.
 */
export default function FocusTimerBar({
  problem,
  elapsedSeconds = 0,
  isRunning = false,
  onTogglePause,
  onReset,
  onFinish,
  onCancel,
}) {
  if (!problem) return null;

  const targetMinutes = getTargetMinutesForDifficulty(problem.difficulty);
  const targetSeconds = targetMinutes * 60;
  const pct = Math.min(100, Math.round((elapsedSeconds / targetSeconds) * 100));
  const isOverBudget = elapsedSeconds > targetSeconds;
  const computedLogMinutes = Math.max(1, Math.round(elapsedSeconds / 60));

  return (
    <div
      role="region"
      aria-label="Active revision focus timer"
      className="rounded-2xl border border-accent/45 bg-surface shadow-elevated overflow-hidden"
    >
      <div className="p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3.5">
        {/* Left: Active Problem + Pace Context */}
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-accent/15 border border-accent/30 text-accent flex items-center justify-center shrink-0 mt-0.5">
            <Timer className={`w-4 h-4 ${isRunning ? 'animate-pulse' : ''}`} />
          </div>

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-mono uppercase tracking-wider font-semibold text-accent">
                {isRunning ? 'Focus Session Active' : 'Session Paused'}
              </span>
              <DifficultyBadge difficulty={problem.difficulty} />
              <span className="text-[11px] font-mono text-text-secondary">
                Target pace: {targetMinutes}m
              </span>
            </div>

            <div className="flex items-center gap-2 min-w-0">
              <p className="text-sm sm:text-base font-bold text-text truncate">
                {problem.title}
              </p>
              {toSafeExternalUrl(problem.link) && (
                <a
                  href={toSafeExternalUrl(problem.link)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted hover:text-accent shrink-0 p-0.5 rounded transition-colors"
                  title="Open problem statement"
                  aria-label="Open problem statement"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Right: Tabular Clock + Controls */}
        <div className="flex flex-wrap items-center justify-between md:justify-end gap-2 sm:gap-2.5 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-line/60">
          <div className="px-3 py-1 rounded-xl bg-surface-2 border border-line text-center">
            <span
              data-testid="focus-timer-clock"
              className={`text-lg sm:text-xl font-mono font-bold tabular-nums tracking-tight ${
                isOverBudget ? 'text-rose-600 dark:text-rose-400' : 'text-text'
              }`}
            >
              {formatElapsedClock(elapsedSeconds)}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onTogglePause}
              className="h-9 px-3 rounded-xl border border-line bg-surface-2 hover:bg-surface-hover text-text text-xs font-mono font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              aria-label={isRunning ? 'Pause timer' : 'Resume timer'}
            >
              {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 text-accent" />}
              <span>{isRunning ? 'Pause' : 'Resume'}</span>
            </button>

            <button
              type="button"
              onClick={onReset}
              className="h-9 w-9 p-0 rounded-xl border border-line bg-surface-2 hover:bg-surface-hover text-text-secondary hover:text-text inline-flex items-center justify-center transition-colors cursor-pointer"
              title="Reset timer"
              aria-label="Reset timer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => onFinish(problem, computedLogMinutes)}
              className="h-9 px-3.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Finish &amp; Log</span>
            </button>

            <button
              type="button"
              onClick={onCancel}
              className="h-9 w-9 p-0 rounded-xl border border-line bg-surface-2 hover:bg-surface-hover text-text-secondary hover:text-danger inline-flex items-center justify-center transition-colors cursor-pointer"
              title="End focus session"
              aria-label="End focus session"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Target Pace Progress Bar */}
      <div className="h-1 w-full bg-surface-2">
        <div
          className={`h-full transition-all duration-300 ${
            isOverBudget ? 'bg-rose-500' : pct >= 75 ? 'bg-amber-500' : 'bg-accent'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
