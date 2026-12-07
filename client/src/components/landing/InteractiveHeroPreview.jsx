import React, { useState } from 'react';
import { Bot, CalendarClock, BarChart3, CheckCircle2, Clock, AlertCircle } from 'lucide-react';

const OUTCOME_STATES = {
  struggled: {
    id: 'struggled',
    label: 'Struggled',
    intervalTag: '2d cycle',
    daysElapsed: 7,
    score: '5.50',
    badgeText: 'Overdue · #1',
    badgeClass: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/25',
    nextReview: 'Due now (+2.0 struggle weight)',
    coachTip: 'Re-solve min-heap merge invariant cleanly in 25m without editorial hints.',
  },
  revisit_needed: {
    id: 'revisit_needed',
    label: 'Revisit',
    intervalTag: '5d cycle',
    daysElapsed: 7,
    score: '2.40',
    badgeText: 'Due today',
    badgeClass: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/25',
    nextReview: 'Due now (+1.0 revisit weight)',
    coachTip: 'Tighten k-way pointer handoff to hit target O(N log k) runtime.',
  },
  solved: {
    id: 'solved',
    label: 'Solved',
    intervalTag: '14d cycle',
    daysElapsed: 7,
    score: '0.50',
    badgeText: 'Scheduled',
    badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25',
    nextReview: 'Next review in 7 days',
    coachTip: 'Recall verified. Shift next session focus to Dynamic Programming transitions.',
  },
};

const TOPIC_BARS = [
  { topic: 'Dynamic Programming', ratio: 54, label: '54% struggle' },
  { topic: 'Graphs & Shortest Path', ratio: 36, label: '36% struggle' },
  { topic: 'Sliding Window', ratio: 14, label: '14% struggle' },
];

/**
 * InteractiveHeroPreview: Clean hairline-divided live Leitner & AI Coach preview.
 * Uses minimal nesting and crisp tabular metrics for effortless scannability.
 */
export default function InteractiveHeroPreview() {
  const [activeTab, setActiveTab] = useState('queue');
  const [selectedOutcome, setSelectedOutcome] = useState('struggled');

  const sim = OUTCOME_STATES[selectedOutcome];

  return (
    <div
      aria-label="Interactive DSA Tracker spaced repetition preview"
      className="rounded-2xl border border-line bg-surface shadow-elevated divide-y divide-line overflow-hidden"
    >
      {/* 1. Header Bar */}
      <div className="px-4 sm:px-5 py-3 bg-surface-2/40 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-1.5 h-1.5 rounded-full bg-accent shrink-0" aria-hidden="true" />
          <span className="text-[11px] font-mono uppercase tracking-wider text-text-secondary whitespace-nowrap truncate">
            <span className="sm:hidden">Simulator</span>
            <span className="hidden sm:inline">Live Cockpit Preview</span>
          </span>
        </div>

        <div
          role="tablist"
          aria-label="Preview view switch"
          className="inline-flex items-center rounded-lg border border-line bg-bg p-0.5 text-[11px] font-mono shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'queue'}
            onClick={() => setActiveTab('queue')}
            className={`whitespace-nowrap px-2 sm:px-2.5 py-1 rounded-md transition-colors inline-flex items-center gap-1 cursor-pointer ${
              activeTab === 'queue'
                ? 'bg-surface text-text font-semibold shadow-xs'
                : 'text-text-secondary hover:text-text'
            }`}
          >
            <CalendarClock className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>Revision</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'analytics'}
            onClick={() => setActiveTab('analytics')}
            className={`whitespace-nowrap px-2 sm:px-2.5 py-1 rounded-md transition-colors inline-flex items-center gap-1 cursor-pointer ${
              activeTab === 'analytics'
                ? 'bg-surface text-text font-semibold shadow-xs'
                : 'text-text-secondary hover:text-text'
            }`}
          >
            <BarChart3 className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>Weakness AI</span>
          </button>
        </div>
      </div>

      {activeTab === 'queue' ? (
        <>
          {/* 2. Problem & Tabular Priority Readout */}
          <div className="px-4 sm:px-5 py-4 flex items-center justify-between gap-4">
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono text-text-secondary">
                  LeetCode · Hard · {sim.daysElapsed}d ago
                </span>
                <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold ${sim.badgeClass}`}>
                  {sim.badgeText}
                </span>
              </div>
              <p className="text-base font-display font-bold text-text truncate">
                Merge k Sorted Lists
              </p>
              <p className="text-[11px] font-mono text-text-secondary">
                {sim.nextReview}
              </p>
            </div>

            <div className="text-right shrink-0 pl-3 border-l border-line">
              <span className="text-[10px] font-mono uppercase tracking-wider text-text-secondary block">
                Priority
              </span>
              <span className="text-2xl font-mono font-bold text-text tabular-nums leading-tight block mt-0.5">
                {sim.score}
              </span>
            </div>
          </div>

          {/* 3. Segmented Outcome Switcher */}
          <div className="px-4 sm:px-5 py-3.5 bg-surface-2/25 space-y-2">
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setSelectedOutcome('struggled')}
                className={`h-9 px-2 rounded-lg border text-xs font-mono font-medium transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  selectedOutcome === 'struggled'
                    ? 'bg-rose-600 text-white border-rose-600 font-semibold'
                    : 'bg-surface border-line text-text-secondary hover:text-text hover:bg-surface-hover'
                }`}
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Struggled</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedOutcome('revisit_needed')}
                className={`h-9 px-2 rounded-lg border text-xs font-mono font-medium transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  selectedOutcome === 'revisit_needed'
                    ? 'bg-amber-600 text-white border-amber-600 font-semibold'
                    : 'bg-surface border-line text-text-secondary hover:text-text hover:bg-surface-hover'
                }`}
              >
                <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Revisit</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedOutcome('solved')}
                className={`h-9 px-2 rounded-lg border text-xs font-mono font-medium transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  selectedOutcome === 'solved'
                    ? 'bg-emerald-600 text-white border-emerald-600 font-semibold'
                    : 'bg-surface border-line text-text-secondary hover:text-text hover:bg-surface-hover'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Solved</span>
              </button>
            </div>
          </div>

          {/* 4. Quiet AI Insight Strip */}
          <div className="px-4 sm:px-5 py-3 flex items-start gap-2.5 bg-bg/50">
            <Bot className="w-4 h-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-xs text-text-secondary leading-relaxed">
              <span className="font-semibold text-text">Gemini Coach:</span> {sim.coachTip}
            </p>
          </div>
        </>
      ) : (
        <>
          <div className="px-4 sm:px-5 py-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-text">Topic Struggle Breakdown</span>
              <span className="font-mono text-[11px] text-text-secondary">Last 30d</span>
            </div>
            <div className="space-y-2.5">
              {TOPIC_BARS.map((item) => (
                <div key={item.topic} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-text font-medium truncate">{item.topic}</span>
                    <span className="font-mono text-[11px] text-text-secondary shrink-0">
                      {item.label}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-surface-2 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        item.ratio >= 50
                          ? 'bg-rose-500'
                          : item.ratio >= 30
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                      }`}
                      style={{ width: `${item.ratio}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="px-4 sm:px-5 py-3 flex items-start gap-2.5 bg-bg/50">
            <Bot className="w-4 h-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-xs text-text-secondary leading-relaxed">
              <span className="font-semibold text-text">Verdict:</span> Sliding Window is
              interview-ready (86% optimal). Focus next 2 drills on DP transitions.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
