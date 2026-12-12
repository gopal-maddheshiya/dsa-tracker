import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  Bot,
  CalendarClock,
  BarChart3,
  CheckCircle2,
  Clock,
  AlertCircle,
  Pause,
  Play,
} from 'lucide-react';

const OUTCOME_KEYS = ['struggled', 'revisit_needed', 'solved'];

const OUTCOME_STATES = {
  struggled: {
    id: 'struggled',
    label: 'Struggled',
    intervalTag: '2d cycle',
    daysElapsed: 7,
    scoreValue: 5.5,
    retentionPct: 28,
    retentionLabel: '28% Fading',
    barClass: 'bg-rose-500',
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
    scoreValue: 2.4,
    retentionPct: 62,
    retentionLabel: '62% Shaky',
    barClass: 'bg-amber-500',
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
    scoreValue: 0.5,
    retentionPct: 94,
    retentionLabel: '94% Locked In',
    barClass: 'bg-emerald-500',
    badgeText: 'Scheduled',
    badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25',
    nextReview: 'Next review in 7 days',
    coachTip: 'Recall verified. Shift next session focus to Dynamic Programming transitions.',
  },
};

const TOPIC_BARS = [
  {
    id: 'dp',
    topic: 'Dynamic Programming',
    ratio: 54,
    label: '54% struggle',
    verdict: 'High friction on state transitions. Queue Edit Distance & Coin Change in 2d cycles.',
  },
  {
    id: 'graphs',
    topic: 'Graphs & Shortest Path',
    ratio: 36,
    label: '36% struggle',
    verdict: 'Moderate edge-case misses on Dijkstra & Topo Sort. Target 2 timed drills this week.',
  },
  {
    id: 'window',
    topic: 'Sliding Window',
    ratio: 14,
    label: '14% struggle',
    verdict: 'Sliding Window is interview-ready (86% optimal). Keep 14d spaced check-ins.',
  },
];

/**
 * InteractiveHeroPreview: Interactive Leitner priority + Weakness AI simulator.
 * Features auto-cycling live preview (with pause/play toggle), GSAP score tweening,
 * subtle pointer-device 3D tilt, and equalized height across tabs.
 */
export default function InteractiveHeroPreview() {
  const [activeTab, setActiveTab] = useState('queue');
  const [selectedOutcome, setSelectedOutcome] = useState('struggled');
  const [selectedTopic, setSelectedTopic] = useState('dp');
  const [isAutoPlaying, setIsAutoPlaying] = useState(() => {
    if (typeof window === 'undefined') return false;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [isHovered, setIsHovered] = useState(false);
  const [displayScore, setDisplayScore] = useState('5.50');
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const scoreObjRef = useRef({ val: 5.5 });
  const sim = OUTCOME_STATES[selectedOutcome];
  const activeTopic = TOPIC_BARS.find((t) => t.id === selectedTopic) || TOPIC_BARS[0];

  // Auto-cycle outcomes until visitor interacts or toggles pause
  useEffect(() => {
    if (!isAutoPlaying || isHovered || activeTab !== 'queue') return undefined;
    const timer = window.setInterval(() => {
      setSelectedOutcome((prev) => {
        const nextIdx = (OUTCOME_KEYS.indexOf(prev) + 1) % OUTCOME_KEYS.length;
        return OUTCOME_KEYS[nextIdx];
      });
    }, 3200);
    return () => window.clearInterval(timer);
  }, [isAutoPlaying, isHovered, activeTab]);

  // Smoothly tween Priority Score readout whenever outcome changes
  useEffect(() => {
    if (typeof window === 'undefined') {
      setDisplayScore(sim.scoreValue.toFixed(2));
      return undefined;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      scoreObjRef.current.val = sim.scoreValue;
      setDisplayScore(sim.scoreValue.toFixed(2));
      return undefined;
    }

    const tween = gsap.to(scoreObjRef.current, {
      val: sim.scoreValue,
      duration: 0.35,
      ease: 'power2.out',
      onUpdate: () => setDisplayScore(scoreObjRef.current.val.toFixed(2)),
    });
    return () => tween.kill();
  }, [sim.scoreValue]);

  const handleManualOutcome = (outcomeId) => {
    setIsAutoPlaying(false);
    setSelectedOutcome(outcomeId);
  };

  const handlePointerMove = (e) => {
    if (typeof window === 'undefined') return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const normX = (e.clientX - rect.left) / rect.width - 0.5;
    const normY = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-normY * 4.5).toFixed(2)),
      ry: Number((normX * 4.5).toFixed(2)),
    });
  };

  const resetTilt = () => {
    setIsHovered(false);
    setTilt({ rx: 0, ry: 0 });
  };

  return (
    <div
      className="relative"
      onMouseEnter={() => setIsHovered(true)}
      onMouseMove={handlePointerMove}
      onMouseLeave={resetTilt}
    >
      {/* Subtle Studio Halo behind Simulator */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-3 rounded-3xl bg-gradient-to-tr from-accent/15 via-transparent to-cyan-500/10 blur-xl opacity-80 dark:opacity-95"
      />

      <div
        aria-label="Interactive DSA Tracker spaced repetition preview"
        style={{
          transform: `perspective(1100px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transition: isHovered ? 'transform 120ms ease-out' : 'transform 380ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        className="relative rounded-2xl border border-line bg-surface/95 backdrop-blur-sm shadow-elevated divide-y divide-line overflow-hidden"
      >
        {/* 1. Header Bar */}
        <div className="px-3.5 sm:px-5 py-3 bg-surface-2/50 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-2 h-2 rounded-full bg-accent shrink-0 ${isAutoPlaying ? 'animate-pulse' : ''}`}
              aria-hidden="true"
            />
            <span className="text-[11px] font-mono uppercase tracking-wider text-text-secondary whitespace-nowrap truncate">
              <span className="sm:hidden">Live Simulator</span>
              <span className="hidden sm:inline">Live Leitner Simulator</span>
            </span>

            {activeTab === 'queue' && (
              <button
                type="button"
                onClick={() => setIsAutoPlaying((prev) => !prev)}
                aria-label={isAutoPlaying ? 'Pause live simulator cycle' : 'Resume live simulator cycle'}
                title={isAutoPlaying ? 'Pause auto demo' : 'Play auto demo'}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-line bg-bg text-[10px] font-mono text-text-secondary hover:text-text transition-colors cursor-pointer shrink-0"
              >
                {isAutoPlaying ? (
                  <>
                    <Pause className="w-2.5 h-2.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Auto</span>
                  </>
                ) : (
                  <>
                    <Play className="w-2.5 h-2.5 text-accent" aria-hidden="true" />
                    <span className="hidden sm:inline">Paused</span>
                  </>
                )}
              </button>
            )}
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
              onClick={() => {
                setIsAutoPlaying(false);
                setActiveTab('analytics');
              }}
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

        {/* Fixed Minimum Height Body so Toggling Tabs Never Jumps Page */}
        <div className="min-h-[272px] flex flex-col justify-between divide-y divide-line">
          {activeTab === 'queue' ? (
            <>
              {/* 2. Problem & Tabular Priority Readout */}
              <div className="px-3.5 sm:px-5 py-4 space-y-3">
                <div className="flex items-start justify-between gap-3 sm:gap-4">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <span className="text-[11px] font-mono text-text-secondary whitespace-nowrap">
                        LeetCode · Hard · {sim.daysElapsed}d ago
                      </span>
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold whitespace-nowrap transition-colors ${sim.badgeClass}`}>
                        {sim.badgeText}
                      </span>
                    </div>
                    <p className="text-sm sm:text-base font-display font-bold text-text truncate">
                      Merge k Sorted Lists
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-text-secondary">
                      <span>{sim.nextReview}</span>
                      <span className="px-1.5 py-0.5 rounded bg-surface-2 border border-line text-[10px] text-text">
                        {sim.intervalTag}
                      </span>
                    </div>
                  </div>

                  <div className="text-right shrink-0 pl-3 border-l border-line">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-text-secondary block">
                      Priority
                    </span>
                    <span className="text-xl sm:text-2xl font-mono font-bold text-text tabular-nums leading-tight block mt-0.5">
                      {displayScore}
                    </span>
                  </div>
                </div>

                {/* Dynamic Memory Retention Meter */}
                <div className="space-y-1 pt-0.5">
                  <div className="flex items-center justify-between text-[10.5px] font-mono">
                    <span className="text-text-secondary">Estimated recall stability</span>
                    <span className="font-semibold text-text">{sim.retentionLabel}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-surface-2 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ease-out ${sim.barClass}`}
                      style={{ width: `${sim.retentionPct}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* 3. Segmented Outcome Switcher */}
              <div className="px-3.5 sm:px-5 py-3.5 bg-surface-2/30 space-y-2.5">
                <div className="flex items-center justify-between text-[10px] font-mono text-text-secondary">
                  <span>Tap outcome to simulate</span>
                  <span>Priority = Days × Weight</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={() => handleManualOutcome('struggled')}
                    className={`h-10 sm:h-9 px-1.5 sm:px-2.5 rounded-lg border text-[11px] sm:text-xs font-mono font-medium transition-all inline-flex items-center justify-center gap-1 sm:gap-1.5 cursor-pointer ${
                      selectedOutcome === 'struggled'
                        ? 'bg-rose-600 text-white border-rose-600 font-semibold shadow-xs'
                        : 'bg-surface border-line text-text-secondary hover:text-text hover:bg-surface-hover'
                    }`}
                  >
                    <AlertCircle className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">Struggled</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleManualOutcome('revisit_needed')}
                    className={`h-10 sm:h-9 px-1.5 sm:px-2.5 rounded-lg border text-[11px] sm:text-xs font-mono font-medium transition-all inline-flex items-center justify-center gap-1 sm:gap-1.5 cursor-pointer ${
                      selectedOutcome === 'revisit_needed'
                        ? 'bg-amber-600 text-white border-amber-600 font-semibold shadow-xs'
                        : 'bg-surface border-line text-text-secondary hover:text-text hover:bg-surface-hover'
                    }`}
                  >
                    <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">Revisit</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleManualOutcome('solved')}
                    className={`h-10 sm:h-9 px-1.5 sm:px-2.5 rounded-lg border text-[11px] sm:text-xs font-mono font-medium transition-all inline-flex items-center justify-center gap-1 sm:gap-1.5 cursor-pointer ${
                      selectedOutcome === 'solved'
                        ? 'bg-emerald-600 text-white border-emerald-600 font-semibold shadow-xs'
                        : 'bg-surface border-line text-text-secondary hover:text-text hover:bg-surface-hover'
                    }`}
                  >
                    <CheckCircle2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">Solved</span>
                  </button>
                </div>
              </div>

              {/* 4. Animated AI Insight Strip */}
              <div key={sim.id} className="showcase-enter px-3.5 sm:px-5 py-3 flex items-start gap-2.5 bg-bg/60">
                <Bot className="w-4 h-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />
                <p className="text-xs text-text-secondary leading-relaxed">
                  <span className="font-semibold text-text">Gemini Coach:</span> {sim.coachTip}
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="px-3.5 sm:px-5 py-4 space-y-2.5 flex-1 flex flex-col justify-center">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-text">Tap a topic to inspect verdict</span>
                  <span className="font-mono text-[11px] text-text-secondary">Last 30d</span>
                </div>
                <div className="space-y-2">
                  {TOPIC_BARS.map((item) => {
                    const isPicked = item.id === activeTopic.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedTopic(item.id)}
                        className={`w-full text-left p-2 rounded-lg border transition-colors cursor-pointer space-y-1.5 ${
                          isPicked
                            ? 'bg-surface-2/80 border-accent/40'
                            : 'bg-transparent border-transparent hover:bg-surface-2/40'
                        }`}
                      >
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
                      </button>
                    );
                  })}
                </div>
              </div>

              <div key={activeTopic.id} className="showcase-enter px-3.5 sm:px-5 py-3 flex items-start gap-2.5 bg-bg/60">
                <Bot className="w-4 h-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />
                <p className="text-xs text-text-secondary leading-relaxed">
                  <span className="font-semibold text-text">Verdict ({activeTopic.topic}):</span>{' '}
                  {activeTopic.verdict}
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
