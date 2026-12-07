import React from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  RotateCw,
  AlertCircle,
  ArrowRight,
  Compass,
  Lightbulb,
} from 'lucide-react';

const TIER_STYLES = {
  'Interview Ready':
    'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25',
  'Building Momentum':
    'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25',
  'Foundations Focus':
    'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/25',
  'Getting Started':
    'bg-surface-2 text-text-secondary border-line',
};

/**
 * AiCoachCard
 * Displays personalized Gemini AI (or deterministic fallback) interview-readiness diagnosis,
 * top bottlenecks, and clickable 3-step practice plan items.
 */
export default function AiCoachCard({
  insights = null,
  loading = false,
  error = null,
  onRefresh,
}) {
  const tierBadge = TIER_STYLES[insights?.readinessTier] || TIER_STYLES['Getting Started'];
  const isGemini = insights?.source === 'gemini';

  return (
    <section
      data-gsap-section
      aria-label="AI Study Coach"
      className="p-4 sm:p-6 rounded-2xl specular-card border-t-2 border-t-accent/75 space-y-4"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-accent/10 border border-accent/25 text-accent flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm sm:text-base font-bold text-text tracking-tight">
                {isGemini ? 'Gemini AI Study Coach' : 'Smart Study Coach'}
              </h2>
              {insights?.readinessTier && !loading && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold border ${tierBadge}`}
                >
                  {insights.readinessTier}
                </span>
              )}
            </div>
            <p className="text-[11px] text-text-secondary truncate">
              {isGemini && insights?.model
                ? `Live pattern diagnosis via ${insights.model}`
                : 'Personalized diagnosis & next practice steps from your logs'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onRefresh?.()}
          disabled={loading}
          className="h-8 px-3 inline-flex items-center gap-1.5 rounded-xl bg-surface-2 hover:bg-surface-hover border border-line text-[11px] font-mono font-medium text-text transition-all active:scale-95 disabled:opacity-55 cursor-pointer shrink-0"
          title="Regenerate AI coaching insights"
        >
          <RotateCw className={`w-3.5 h-3.5 text-accent ${loading ? 'animate-spin' : ''}`} />
          <span>{loading ? 'Analyzing...' : 'Refresh Insight'}</span>
        </button>
      </div>

      {/* Body States */}
      {loading && !insights ? (
        <div className="space-y-3 animate-pulse pt-1">
          <div className="h-4 bg-surface-2 rounded w-3/4" />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1">
            <div className="h-28 bg-surface-2/70 rounded-xl border border-line/60" />
            <div className="h-28 bg-surface-2/70 rounded-xl border border-line/60" />
          </div>
        </div>
      ) : error && !insights ? (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-rose-700 dark:text-rose-400">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => onRefresh?.()}
            className="px-3 py-1.5 rounded-lg bg-surface-2 border border-line text-text font-medium hover:bg-surface-hover shrink-0"
          >
            Retry
          </button>
        </div>
      ) : insights ? (
        <div className="space-y-4">
          {error && (
            <div className="px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-500/25 flex items-center justify-between gap-2 text-xs text-amber-700 dark:text-amber-400">
              <span>{error} Showing previous coaching brief.</span>
              <button
                type="button"
                onClick={() => onRefresh?.()}
                className="font-mono underline hover:text-text shrink-0 cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}
          {/* Plain-English Verdict */}
          <p className="text-xs sm:text-[13px] text-text leading-relaxed bg-surface-2/55 border border-line/80 rounded-xl px-3.5 py-3">
            {insights.verdict}
          </p>

          {/* 2-Column Insights Grid: Bottlenecks vs Next Study Steps */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Bottlenecks */}
            <div className="lg:col-span-5 p-3.5 rounded-xl bg-surface-2/40 border border-line/70 space-y-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider font-semibold text-rose-600 dark:text-rose-400">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>What Needs Attention</span>
              </div>
              <ul className="space-y-2">
                {(insights.bottlenecks || []).map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs text-text-secondary leading-relaxed">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 mt-1.5 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Actionable Study Plan */}
            <div className="lg:col-span-7 p-3.5 rounded-xl bg-surface-2/40 border border-line/70 space-y-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider font-semibold text-accent">
                <Compass className="w-3.5 h-3.5 shrink-0" />
                <span>Recommended Next Steps</span>
              </div>
              <div className="space-y-2">
                {(insights.studyPlan || []).map((step, idx) => (
                  <Link
                    key={idx}
                    to={step.route || '/problems'}
                    className="group flex items-center justify-between gap-3 p-2.5 rounded-xl bg-surface hover:bg-surface-hover border border-line/80 hover:border-accent/45 transition-all"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono font-bold text-accent bg-accent/10 px-1.5 py-0.5 rounded shrink-0">
                          0{idx + 1}
                        </span>
                        <span className="text-xs font-semibold text-text group-hover:text-accent transition-colors truncate">
                          {step.title}
                        </span>
                      </div>
                      <p className="text-[11px] text-text-secondary mt-0.5 leading-snug line-clamp-2">
                        {step.detail}
                      </p>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-muted group-hover:text-accent group-hover:translate-x-0.5 transition-all shrink-0" />
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Code Approach & Pacing Tip */}
          {insights.approachTip && (
            <div className="flex items-start gap-2 text-[11px] sm:text-xs text-text-secondary px-1">
              <Lightbulb className="w-3.5 h-3.5 text-accent shrink-0 mt-0.5" />
              <span>{insights.approachTip}</span>
            </div>
          )}
        </div>
      ) : null}
    </section>
  );
}
