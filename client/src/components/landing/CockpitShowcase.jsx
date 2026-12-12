import React, { useState } from 'react';
import { LayoutDashboard, Bot, RefreshCw, FolderCode, ArrowRight, Check } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

const COCKPIT_VIEWS = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    shortLabel: 'Dashboard',
    route: 'App / dashboard',
    icon: LayoutDashboard,
    alt: 'DSA Tracker Dashboard showing Daily Mission progress ring, Priority #1 overdue problem, 4 KPI sparklines, Solve Trend chart, and Revision Queue',
    caption: 'Daily mission focus, priority revision queue, and weekly solved velocity.',
    highlights: ['Daily Goal Ring', 'Priority #1 Alert', 'Weekly Trend'],
  },
  {
    id: 'analytics',
    label: 'Gemini AI Analytics',
    shortLabel: 'AI Coach',
    route: 'App / analytics',
    icon: Bot,
    alt: 'DSA Tracker Practice Analytics featuring live Gemini AI Study Coach diagnosis, bottlenecks, and recommended study actions',
    caption: 'Live Gemini AI diagnosis of solve rates, topic struggle ratios, and next actions.',
    highlights: ['Topic Struggle Ratio', '84-Day Heatmap', 'Gemini Study Coach'],
  },
  {
    id: 'revision',
    label: 'Revision Queue',
    shortLabel: 'Revisions',
    route: 'App / revision',
    icon: RefreshCw,
    alt: 'DSA Tracker Revision Queue ranking overdue problems deterministically using the Leitner priority formula',
    caption: 'Leitner priority queue surfacing overdue problems before retention fades.',
    highlights: ['2 / 5 / 14d Queue', 'Built-in Focus Timer', 'Overdue First'],
  },
  {
    id: 'problems',
    label: 'Problem Bank',
    shortLabel: 'Problems',
    route: 'App / problems',
    icon: FolderCode,
    alt: 'DSA Tracker Problem Bank showing difficulty filters, topic tags, Curated Starter Sheets, and practice attempt logs',
    caption: 'Multi-platform problem bank with approach logs and 1-click starter sheets.',
    highlights: ['Syntax Code Notes', '5-Platform Sync', '1-Click Starter Packs'],
  },
];

/**
 * CockpitShowcase: Architectural multi-tab product gallery displaying crisp
 * real UI screenshots across Dashboard, Analytics, Revision, and Problems.
 */
export default function CockpitShowcase({ onTryDemo, demoLoading = false }) {
  const { theme } = useTheme();
  const [activeId, setActiveId] = useState('dashboard');

  const isLight = theme === 'light';
  const activeView = COCKPIT_VIEWS.find((v) => v.id === activeId) || COCKPIT_VIEWS[0];
  const imageSrc = `/previews/${activeView.id}-${isLight ? 'light' : 'dark'}.webp`;

  return (
    <div className="space-y-5">
      {/* Responsive Tab Bar: Clean 2x2 Grid on Mobile, Centered Pill Strip on Tablet/Laptop */}
      <div className="flex justify-center">
        <div
          role="tablist"
          aria-label="Workspace views showcase"
          className="grid grid-cols-2 sm:inline-flex items-center gap-1.5 sm:gap-1 p-1.5 sm:p-1 rounded-xl border border-line bg-surface w-full sm:w-auto shadow-xs"
        >
          {COCKPIT_VIEWS.map((view) => {
            const Icon = view.icon;
            const isSelected = view.id === activeId;
            return (
              <button
                key={view.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveId(view.id)}
                className={`whitespace-nowrap h-10 sm:h-8 px-3 rounded-lg text-xs font-mono font-medium transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  isSelected
                    ? 'bg-accent/15 dark:bg-accent/20 text-accent font-semibold border border-accent/30 shadow-xs'
                    : 'text-text-secondary hover:text-text border border-transparent hover:bg-surface-2/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="sm:hidden">{view.shortLabel}</span>
                <span className="hidden sm:inline">{view.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Browser Window Frame with Subtle Studio Glow */}
      <div className="relative">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-6 -inset-y-4 bg-[radial-gradient(ellipse_at_center,rgba(249,115,22,0.10),transparent_68%)] blur-2xl"
        />
        <div className="relative rounded-2xl border border-line bg-surface shadow-elevated overflow-hidden">
          <div className="px-3.5 sm:px-4 py-2.5 border-b border-line bg-surface-2/60 flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500/45" />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500/45" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/45" />
            </div>

            <div className="px-3 py-0.5 rounded-md border border-line bg-bg text-[11px] font-mono text-text-secondary truncate max-w-xs w-full text-center">
              {activeView.route}
            </div>

            <span className="hidden sm:inline-block text-[10px] font-mono text-text-secondary shrink-0">
              {isLight ? 'Porcelain Light' : 'Obsidian Dark'}
            </span>
          </div>

          <div className="bg-bg aspect-[1280/780] overflow-hidden group">
            <img
              key={imageSrc}
              src={imageSrc}
              alt={activeView.alt}
              width="1280"
              height="780"
              loading="lazy"
              className="showcase-enter w-full h-full block object-cover object-top transition-transform duration-500 group-hover:scale-[1.008]"
            />
          </div>

          <div key={activeView.id} className="showcase-enter px-4 sm:px-5 py-3.5 border-t border-line bg-surface flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1.5">
              <p className="text-xs text-text-secondary [text-wrap:pretty]">{activeView.caption}</p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono text-text/80">
                {activeView.highlights.map((item) => (
                  <span key={item} className="inline-flex items-center gap-1">
                    <Check className="w-3 h-3 text-accent shrink-0" aria-hidden="true" />
                    <span>{item}</span>
                  </span>
                ))}
              </div>
            </div>
            {onTryDemo && (
              <button
                type="button"
                onClick={onTryDemo}
                disabled={demoLoading}
                className="self-start sm:self-auto shrink-0 min-h-[36px] text-xs font-mono font-semibold text-accent hover:underline inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <span>{demoLoading ? 'Launching Demo...' : 'Open Live Demo'}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
