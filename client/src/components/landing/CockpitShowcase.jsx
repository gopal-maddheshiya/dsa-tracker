import React, { useState } from 'react';
import { LayoutDashboard, Bot, RefreshCw, FolderCode, ArrowRight } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

const COCKPIT_VIEWS = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    route: '/dashboard',
    icon: LayoutDashboard,
    alt: 'DSA Tracker Dashboard showing Daily Mission progress ring, Priority #1 overdue problem, 4 KPI sparklines, Solve Trend chart, and Revision Queue',
    caption: 'Daily mission focus, priority revision queue, and weekly solved velocity.',
  },
  {
    id: 'analytics',
    label: 'Gemini AI Analytics',
    route: '/analytics',
    icon: Bot,
    alt: 'DSA Tracker Practice Analytics featuring live Gemini AI Study Coach diagnosis, bottlenecks, and recommended study actions',
    caption: 'Live Gemini AI diagnosis of solve rates, topic struggle ratios, and next actions.',
  },
  {
    id: 'revision',
    label: 'Revision Queue',
    route: '/revision',
    icon: RefreshCw,
    alt: 'DSA Tracker Revision Queue ranking overdue problems deterministically using the Leitner priority formula',
    caption: 'Leitner priority queue surfacing overdue problems before retention fades.',
  },
  {
    id: 'problems',
    label: 'Problem Bank',
    route: '/problems',
    icon: FolderCode,
    alt: 'DSA Tracker Problem Bank showing difficulty filters, topic tags, Curated Starter Sheets, and practice attempt logs',
    caption: 'Multi-platform problem bank with approach logs and 1-click starter sheets.',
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
    <div className="space-y-4">
      {/* Centered Minimal Tab Bar */}
      <div className="flex justify-start sm:justify-center">
        <div
          role="tablist"
          aria-label="Workspace views showcase"
          className="inline-flex items-center gap-1 p-1 rounded-xl border border-line bg-surface overflow-x-auto scrollbar-none max-w-full"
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
                className={`whitespace-nowrap shrink-0 h-8 px-3 rounded-lg text-xs font-mono font-medium transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                  isSelected
                    ? 'bg-surface-2 text-text font-semibold shadow-xs border border-line'
                    : 'text-text-secondary hover:text-text border border-transparent'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-accent' : ''}`} aria-hidden="true" />
                <span>{view.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Browser Window Frame */}
      <div className="rounded-2xl border border-line bg-surface shadow-elevated overflow-hidden">
        <div className="px-3.5 py-2.5 border-b border-line bg-surface-2/60 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
            <span className="w-2.5 h-2.5 rounded-full bg-text-secondary/25" />
            <span className="w-2.5 h-2.5 rounded-full bg-text-secondary/25" />
            <span className="w-2.5 h-2.5 rounded-full bg-text-secondary/25" />
          </div>

          <div className="px-3 py-0.5 rounded-md border border-line bg-bg text-[11px] font-mono text-text-secondary truncate max-w-sm w-full text-center">
            dsa-tracker-gopal.vercel.app{activeView.route}
          </div>

          <span className="hidden sm:inline-block text-[10px] font-mono text-text-secondary shrink-0">
            {isLight ? 'Porcelain Light' : 'Obsidian Dark'}
          </span>
        </div>

        <div className="bg-bg">
          <img
            src={imageSrc}
            alt={activeView.alt}
            width="1280"
            height="780"
            loading="lazy"
            className="w-full h-auto block object-cover"
          />
        </div>

        <div className="px-4 sm:px-5 py-3 border-t border-line bg-surface flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <p className="text-xs text-text-secondary">{activeView.caption}</p>
          {onTryDemo && (
            <button
              type="button"
              onClick={onTryDemo}
              disabled={demoLoading}
              className="self-start sm:self-auto shrink-0 text-xs font-mono font-semibold text-accent hover:underline inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
            >
              <span>{demoLoading ? 'Launching Demo...' : 'Open Live Demo'}</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
