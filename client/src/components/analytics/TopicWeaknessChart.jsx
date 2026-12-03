import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import SpotlightCard from '../common/SpotlightCard.jsx';
import {
  Grid,
  Link2,
  Share2,
  Zap,
  Layers,
  Search,
  Code,
  BookOpen,
  ArrowRight,
  GitBranch,
  Type,
  Cpu,
} from 'lucide-react';

/**
 * Resolve clean Lucide icon per DSA topic name (consistent across all OS/browsers).
 */
function getTopicIcon(topicName = '') {
  const norm = topicName.toLowerCase().trim();
  if (norm.includes('array') || norm.includes('matrix')) return Grid;
  if (norm.includes('string')) return Type;
  if (norm.includes('link')) return Link2;
  if (norm.includes('tree') || norm.includes('bst')) return GitBranch;
  if (norm.includes('graph') || norm.includes('trie')) return Share2;
  if (norm.includes('dynamic') || norm === 'dp') return Cpu;
  if (norm.includes('greedy')) return Zap;
  if (norm.includes('stack') || norm.includes('queue') || norm.includes('heap')) return Layers;
  if (norm.includes('search') || norm.includes('pointer') || norm.includes('sliding')) return Search;
  return Code;
}

/**
 * Determine semantic color styling purely from actual performance / struggle metrics.
 * Prevents misleading color assignments (e.g., showing red for a 100% mastered topic).
 */
export function getPerformanceTheme(strugglePct) {
  if (strugglePct >= 50) {
    return {
      barClass: 'bg-rose-500/85',
      textClass: 'text-rose-600 dark:text-rose-400',
      badgeBg: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
      iconBg: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/15',
    };
  }
  if (strugglePct >= 20) {
    return {
      barClass: 'bg-amber-500/85',
      textClass: 'text-amber-600 dark:text-amber-400',
      badgeBg: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
      iconBg: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/15',
    };
  }
  return {
    barClass: 'bg-emerald-500/85',
    textClass: 'text-emerald-600 dark:text-emerald-400',
    badgeBg: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
    iconBg: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/15',
  };
}

/**
 * TopicWeaknessChart: Topic performance radar with interactive view toggle
 * ("Needs Focus" vs "Most Practiced"), dynamic severity color coding, and clickable filter links.
 */
export default function TopicWeaknessChart({
  topics = [],
  loading = false,
  error = null,
  onRetry = null,
}) {
  const [sortMode, setSortMode] = useState('struggle'); // 'struggle' | 'practiced'

  const hasData = Array.isArray(topics) && topics.length > 0;

  const displayTopics = useMemo(() => {
    if (!hasData) return [];
    const copy = [...topics];
    if (sortMode === 'practiced') {
      copy.sort((a, b) => {
        if ((b.totalAttempts || 0) !== (a.totalAttempts || 0)) {
          return (b.totalAttempts || 0) - (a.totalAttempts || 0);
        }
        return (a.struggleRatio || 0) - (b.struggleRatio || 0);
      });
    } else {
      copy.sort((a, b) => {
        if ((b.struggleRatio || 0) !== (a.struggleRatio || 0)) {
          return (b.struggleRatio || 0) - (a.struggleRatio || 0);
        }
        return (b.totalAttempts || 0) - (a.totalAttempts || 0);
      });
    }
    return copy.slice(0, 8);
  }, [topics, hasData, sortMode]);

  return (
    <SpotlightCard
      as="article"
      spotlightColor="rgba(237, 134, 65, 0.08)"
      borderColor="rgba(237, 134, 65, 0.28)"
      className="p-4 sm:p-5 rounded-2xl specular-card"
    >
      {/* Header with Interactive View Switcher & View All link */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="min-w-0">
          <h2 className="text-sm sm:text-base font-bold text-text tracking-tight">
            {sortMode === 'struggle' ? 'Topic Focus Radar' : 'Most Practiced Topics'}
          </h2>
          <p className="text-[11px] sm:text-xs text-text-secondary mt-0.5">
            {sortMode === 'struggle'
              ? 'Topics ranked by struggle rate (click any topic to filter problems)'
              : 'Topics ranked by total attempt volume & stability'}
          </p>
        </div>

        <div className="flex items-center justify-between gap-2.5 w-full sm:w-auto shrink-0">
          {/* Interactive View Mode Toggle */}
          <div
            role="group"
            aria-label="Topic radar view mode"
            className="grid grid-cols-2 sm:inline-flex flex-1 sm:flex-initial items-center p-0.5 rounded-xl bg-surface-2/80 border border-line"
          >
            <button
              type="button"
              aria-pressed={sortMode === 'struggle'}
              onClick={() => setSortMode('struggle')}
              className={`px-2 sm:px-2.5 py-1.5 sm:py-1 rounded-lg text-[10.5px] sm:text-[11px] font-mono font-semibold transition-all cursor-pointer text-center whitespace-nowrap ${
                sortMode === 'struggle'
                  ? 'bg-surface text-text shadow-xs border border-line/80'
                  : 'text-text-secondary hover:text-text border border-transparent'
              }`}
            >
              Needs Focus
            </button>
            <button
              type="button"
              aria-pressed={sortMode === 'practiced'}
              onClick={() => setSortMode('practiced')}
              className={`px-2 sm:px-2.5 py-1.5 sm:py-1 rounded-lg text-[10.5px] sm:text-[11px] font-mono font-semibold transition-all cursor-pointer text-center whitespace-nowrap ${
                sortMode === 'practiced'
                  ? 'bg-surface text-text shadow-xs border border-line/80'
                  : 'text-text-secondary hover:text-text border border-transparent'
              }`}
            >
              Most Practiced
            </button>
          </div>

          <Link
            to="/analytics"
            className="text-xs text-accent hover:text-accent-hover flex items-center gap-1 transition-colors shrink-0 font-medium"
          >
            <span className="hidden sm:inline">Deep Matrix</span>
            <span className="sm:hidden">Matrix</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Content Area */}
      <div>
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 animate-pulse">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-12 bg-surface-2/40 rounded-xl" />
            ))}
          </div>
        ) : error ? (
          <div className="py-8 border border-line rounded-xl text-center text-xs text-text-secondary bg-surface-2/20">
            Failed to load topic performance
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="block mx-auto mt-2 px-3 py-1 rounded-lg bg-surface-2 border border-line text-accent font-mono hover:border-accent/40 cursor-pointer"
              >
                Retry
              </button>
            )}
          </div>
        ) : !hasData ? (
          <div className="py-8 border border-dashed border-line rounded-xl flex flex-col items-center justify-center p-6 text-center bg-surface-2/10">
            <div className="w-8 h-8 rounded-full bg-accent/10 border border-accent/25 text-accent flex items-center justify-center mb-2">
              <BookOpen className="w-4 h-4" />
            </div>
            <p className="text-xs font-medium text-text">No topic data yet</p>
            <p className="text-[11px] text-text-secondary mt-0.5 max-w-xs">
              Log practice attempts on your problems to uncover struggle ratios and mastery signals per topic.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2.5">
            {displayTopics.map((item) => {
              const Icon = getTopicIcon(item.topic);
              const total = Math.max(1, item.totalAttempts || 0);
              const struggled = Math.max(0, item.struggledCount || 0);
              const cleanCount = Math.max(0, total - struggled);

              const strugglePct = Math.min(100, Math.round((struggled / total) * 100));
              const stabilityPct = Math.max(0, 100 - strugglePct);
              const theme = getPerformanceTheme(strugglePct);

              const barPct = sortMode === 'struggle' ? strugglePct : stabilityPct;
              const displayPct = sortMode === 'struggle' ? `${strugglePct}%` : `${stabilityPct}%`;
              const evidenceText =
                sortMode === 'struggle'
                  ? `${struggled}/${total} struggled`
                  : `${cleanCount}/${total} steady`;
              const rowTitle =
                sortMode === 'struggle'
                  ? `${item.topic}: ${struggled} struggled out of ${total} attempts (click to filter)`
                  : `${item.topic}: ${cleanCount} clean/revisit out of ${total} attempts (click to filter)`;

              return (
                <Link
                  key={item.topic}
                  to={`/problems?topic=${encodeURIComponent(item.topic)}`}
                  className="flex items-center gap-3 p-2.5 rounded-xl border border-transparent hover:border-line/60 hover:bg-surface-2/55 transition-all group min-w-0"
                  title={rowTitle}
                >
                  {/* Topic Icon Squircle */}
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${theme.iconBg}`}
                  >
                    <Icon className="w-4 h-4 stroke-[2.1]" />
                  </div>

                  {/* Topic Name & Progress Meter */}
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-text group-hover:text-accent transition-colors truncate">
                        {item.topic}
                      </span>
                      <div className="flex items-center gap-2 shrink-0 font-mono text-[11px] tabular-nums">
                        <span className="text-text-secondary text-[10px]">
                          {evidenceText}
                        </span>
                        <span className={`font-bold ${theme.textClass}`}>
                          {displayPct}
                        </span>
                      </div>
                    </div>

                    <div className="w-full h-1.5 rounded-full bg-surface-2 overflow-hidden border border-line-subtle/50">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${theme.barClass}`}
                        style={{ width: `${barPct > 0 ? Math.max(5, barPct) : 0}%` }}
                      />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </SpotlightCard>
  );
}
