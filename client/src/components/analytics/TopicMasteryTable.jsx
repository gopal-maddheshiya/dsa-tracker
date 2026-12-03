import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Search, ArrowUpDown, ArrowUp, ArrowDown, ArrowRight } from 'lucide-react';

const TIER_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'Mastered', label: 'Strong' },
  { id: 'Proficient', label: 'Building' },
  { id: 'Needs Practice', label: 'Needs Focus' },
];

function getTierBadge(masteryTier) {
  if (masteryTier === 'Mastered') {
    return {
      label: 'Strong',
      cls: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25',
    };
  }
  if (masteryTier === 'Proficient') {
    return {
      label: 'Building',
      cls: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25',
    };
  }
  return {
    label: 'Needs Focus',
    cls: 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/25',
  };
}

/**
 * TopicMasteryTable
 * Interactive searchable, sortable, clickable breakdown of every DSA topic.
 * Clicking a topic navigates straight to `/problems?topic=<Topic>`.
 */
export default function TopicMasteryTable({ topics = [] }) {
  const [topicSearch, setTopicSearch] = useState('');
  const [masteryFilter, setMasteryFilter] = useState('all');
  const [sortBy, setSortBy] = useState('totalAttempts');
  const [sortDir, setSortDir] = useState('desc');

  const handleSort = (col) => {
    if (sortBy === col) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(col);
      setSortDir(col === 'topic' ? 'asc' : 'desc');
    }
  };

  const sortedTopics = useMemo(() => {
    const q = topicSearch.toLowerCase().trim();
    const filtered = (Array.isArray(topics) ? topics : []).filter((t) => {
      const matchesSearch = t.topic.toLowerCase().includes(q);
      const matchesTier = masteryFilter === 'all' ? true : t.masteryTier === masteryFilter;
      return matchesSearch && matchesTier;
    });

    const mult = sortDir === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      if (sortBy === 'topic') {
        return a.topic.localeCompare(b.topic) * mult;
      }
      if (sortBy === 'solved') {
        const ratioA = (a.solvedCount || 0) / (a.totalProblems || 1);
        const ratioB = (b.solvedCount || 0) / (b.totalProblems || 1);
        return (ratioA - ratioB) * mult || (a.solvedCount - b.solvedCount) * mult;
      }
      return ((a[sortBy] ?? 0) - (b[sortBy] ?? 0)) * mult;
    });
  }, [topics, topicSearch, masteryFilter, sortBy, sortDir]);

  const renderSortIcon = (col) => {
    if (sortBy !== col) return <ArrowUpDown className="w-3 h-3 text-muted/50" />;
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3 h-3 text-accent" />
    ) : (
      <ArrowDown className="w-3 h-3 text-accent" />
    );
  };

  return (
    <div
      data-gsap-section
      className="specular-card rounded-2xl p-5 sm:p-6 space-y-5 overflow-hidden"
    >
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm sm:text-base font-bold text-text">
              Topic Breakdown
            </h3>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-accent/10 text-accent border border-accent/20">
              {sortedTopics.length} Topics
            </span>
          </div>
          <p className="text-xs text-text-secondary mt-0.5">
            Click column headers to sort, or select any topic to practice its problems.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              aria-label="Search topics"
              value={topicSearch}
              onChange={(e) => setTopicSearch(e.target.value)}
              placeholder="Filter topics..."
              className="w-full sm:w-44 bg-surface-2 border border-line rounded-xl pl-8 pr-3 py-1.5 text-xs text-text placeholder-muted focus:outline-none focus:border-accent"
            />
          </div>

          <div
            role="group"
            aria-label="Filter topics by strength"
            className="flex flex-wrap sm:flex-nowrap items-center gap-1 p-1 rounded-xl bg-surface-2 border border-line"
          >
            {TIER_FILTERS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={masteryFilter === tab.id}
                onClick={() => setMasteryFilter(tab.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all whitespace-nowrap cursor-pointer ${
                  masteryFilter === tab.id
                    ? 'bg-accent text-white font-semibold shadow-xs'
                    : 'text-text-secondary hover:text-text hover:bg-surface-hover'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {sortedTopics.length === 0 ? (
        <div className="py-12 text-center text-xs text-muted">
          No topics match your current filter.
        </div>
      ) : (
        <>
          {/* Mobile Cards (< md) */}
          <div className="grid grid-cols-1 gap-2.5 md:hidden">
            {sortedTopics.map((topicItem) => {
              const badge = getTierBadge(topicItem.masteryTier);
              const ratioPct = Math.min(
                100,
                Math.round((topicItem.solvedCount / (topicItem.totalProblems || 1)) * 100)
              );

              return (
                <Link
                  key={`mob-${topicItem.topic}`}
                  to={`/problems?topic=${encodeURIComponent(topicItem.topic)}`}
                  className="p-3.5 rounded-xl bg-surface-2/50 hover:bg-surface-hover border border-line/80 space-y-2.5 block transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-text truncate">
                      {topicItem.topic}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 ${badge.cls}`}>
                      {badge.label}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <div className="flex-1 h-1.5 rounded-full bg-surface-2 overflow-hidden border border-line/40">
                      <div
                        className="h-full bg-accent rounded-full"
                        style={{ width: `${ratioPct}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-mono text-text shrink-0 tabular-nums">
                      {topicItem.solvedCount}/{topicItem.totalProblems} solved
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] font-mono text-text-secondary">
                    <span>
                      Pass: <strong className="text-text">{topicItem.successRate}%</strong>
                    </span>
                    <span>
                      Avg: <strong className="text-text">{topicItem.avgTimeMinutes || 0}m</strong>
                    </span>
                    <span className="text-accent font-semibold inline-flex items-center gap-0.5">
                      Practice <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Desktop & Tablet Sortable Table (>= md) */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-line text-[11px] font-semibold text-text-secondary uppercase tracking-wider select-none">
                  <th className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() => handleSort('topic')}
                      className="inline-flex items-center gap-1 hover:text-text uppercase"
                    >
                      <span>Topic</span>
                      {renderSortIcon('topic')}
                    </button>
                  </th>
                  <th className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() => handleSort('solved')}
                      className="inline-flex items-center gap-1 hover:text-text uppercase"
                    >
                      <span>Solved</span>
                      {renderSortIcon('solved')}
                    </button>
                  </th>
                  <th className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() => handleSort('successRate')}
                      className="inline-flex items-center gap-1 hover:text-text uppercase"
                    >
                      <span>Pass Rate</span>
                      {renderSortIcon('successRate')}
                    </button>
                  </th>
                  <th className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() => handleSort('avgTimeMinutes')}
                      className="inline-flex items-center gap-1 hover:text-text uppercase"
                    >
                      <span>Avg Time</span>
                      {renderSortIcon('avgTimeMinutes')}
                    </button>
                  </th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60 text-xs">
                {sortedTopics.map((topicItem) => {
                  const badge = getTierBadge(topicItem.masteryTier);
                  const ratioPct = Math.min(
                    100,
                    Math.round((topicItem.solvedCount / (topicItem.totalProblems || 1)) * 100)
                  );

                  return (
                    <tr
                      key={topicItem.topic}
                      className="hover:bg-surface-hover/55 transition-colors group"
                    >
                      <td className="py-3 px-3 font-semibold text-text">
                        <Link
                          to={`/problems?topic=${encodeURIComponent(topicItem.topic)}`}
                          className="hover:text-accent transition-colors"
                        >
                          {topicItem.topic}
                        </Link>
                      </td>

                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-text tabular-nums w-11">
                            {topicItem.solvedCount}/{topicItem.totalProblems}
                          </span>
                          <div className="w-16 h-1.5 rounded-full bg-surface-2 overflow-hidden border border-line/40">
                            <div
                              className="h-full bg-accent rounded-full"
                              style={{ width: `${ratioPct}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3 font-mono font-semibold text-text tabular-nums">
                        {topicItem.successRate}%
                      </td>

                      <td className="py-3 px-3 font-mono text-text-secondary tabular-nums">
                        {topicItem.avgTimeMinutes > 0 ? `${topicItem.avgTimeMinutes}m` : '—'}
                      </td>

                      <td className="py-3 px-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-right">
                        <Link
                          to={`/problems?topic=${encodeURIComponent(topicItem.topic)}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-2 hover:bg-accent hover:text-white border border-line hover:border-accent text-[11px] font-mono font-medium text-text-secondary transition-all"
                        >
                          <span>Practice</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
