import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  CalendarClock,
  Layers,
  Moon,
  Sun,
  Zap,
  ChevronDown,
  History,
} from 'lucide-react';
import LogoMark from '../components/common/LogoMark';
import InteractiveHeroPreview from '../components/landing/InteractiveHeroPreview';
import CockpitShowcase from '../components/landing/CockpitShowcase';
import { STARTER_SHEETS_META } from '../data/starterSheetsMeta';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

const BENTO_PILLARS = [
  {
    icon: History,
    title: 'Attempts never overwrite history',
    description:
      'Every retry is logged separately with solve status, duration, and approach quality instead of flattening progress into one spreadsheet cell.',
  },
  {
    icon: CalendarClock,
    title: 'Deterministic 2 / 5 / 14-day recall',
    description:
      'Struggled problems return in 2 days and solved problems stretch to 14 days—ranked automatically by Leitner priority.',
  },
  {
    icon: Bot,
    title: 'Gemini AI Coach on your metrics',
    description:
      'Detects weak categories like Dynamic Programming or Graphs from real failure patterns and recommends targeted next steps.',
  },
  {
    icon: Layers,
    title: 'Start populated, not empty',
    description:
      'Import Blind 75, NeetCode patterns, or Striver packs in one click—or paste any LeetCode URL to auto-fill metadata.',
  },
];

const FAQS = [
  {
    q: 'What is DSA Tracker?',
    a: 'DSA Tracker is a free spaced repetition and analytics workspace designed for Data Structures and Algorithms interview preparation. It tracks every practice attempt, detects weak topics, and surfaces overdue problems before you forget them.',
  },
  {
    q: 'How does spaced repetition work in DSA Tracker?',
    a: 'DSA Tracker uses a deterministic Leitner-inspired queue: problems solved cleanly wait 14 days, problems needing revisit return in 5 days, and struggled problems resurface within 2 days with priority scoring.',
  },
  {
    q: 'Which coding platforms can I track?',
    a: 'You can track problems from LeetCode, GeeksforGeeks (GfG), CodeChef, HackerRank, and custom sources side by side with topic tags, difficulty levels, approach quality, and solve duration.',
  },
  {
    q: 'Does DSA Tracker include AI coding prep guidance?',
    a: 'Yes. The Analytics page includes a Gemini AI Study Coach that inspects your solve rate, recall score, and topic struggle metrics to suggest actionable next steps.',
  },
  {
    q: 'Is DSA Tracker free to use?',
    a: 'Yes, DSA Tracker is free to use. You can create a free account, sign in with Google, import Blind 75 / NeetCode starter sheets, or explore all 35 preloaded sample problems immediately using Try Demo Workspace.',
  },
];

export default function LandingPage() {
  const { theme, toggleTheme } = useTheme();
  const { login } = useAuth();
  const navigate = useNavigate();
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState('');

  const handleDemoStart = async () => {
    if (demoLoading) return;
    setDemoLoading(true);
    setDemoError('');
    try {
      await login('demo@dsa-tracker.local', 'Demo1234!');
      navigate('/dashboard', { replace: true });
    } catch {
      setDemoError('Live demo server is waking up. Please sign in or try again in a moment.');
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg text-text flex flex-col relative">
      {/* Subtle Top Studio Radial Wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[480px] bg-[radial-gradient(ellipse_at_top,rgba(249,115,22,0.08),transparent_65%)]"
      />

      {/* Minimal Header Navigation */}
      <header className="sticky top-0 z-30 border-b border-line/80 bg-bg/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 h-[60px] sm:h-16 flex items-center justify-between gap-2 sm:gap-4 py-2.5">
          <Link to="/" className="inline-flex items-center gap-2 sm:gap-2.5 shrink-0 min-w-0">
            <LogoMark size="sm" animated={false} />
            <span className="font-display font-bold text-sm sm:text-base tracking-tight text-text whitespace-nowrap">
              DSA Tracker
            </span>
          </Link>

          <nav aria-label="Primary navigation" className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 rounded-lg border border-line bg-surface hover:bg-surface-hover text-text transition-colors cursor-pointer shrink-0"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <Link
              to="/login"
              className="px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium rounded-lg text-text-secondary hover:text-text hover:bg-surface-2 transition-colors whitespace-nowrap"
            >
              Sign in
            </Link>
            <Link
              to="/signup"
              className="px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#c2410c] hover:bg-[#9a3412] text-white transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span className="sm:hidden">Get Started</span>
              <span className="hidden sm:inline">Start Free</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1 relative z-10">
        {/* 1. Spacious Editorial Hero + Quiet Interactive Widget */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-14 sm:pt-20 sm:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-10 lg:gap-12">
            {/* Hero Copy */}
            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-2 text-xs font-mono text-text-secondary">
                <span className="w-1.5 h-1.5 rounded-full bg-accent" aria-hidden="true" />
                <span>Spaced Repetition · Topic Analytics · Gemini AI</span>
              </div>

              <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-text leading-[1.08]">
                DSA Tracker that schedules what you&apos;re{' '}
                <span className="text-accent">about to forget.</span>
              </h1>

              <p className="text-sm sm:text-base text-text-secondary leading-relaxed max-w-lg">
                Log LeetCode and GeeksforGeeks attempts separately, automate 2 / 5 / 14-day Leitner
                reviews, and turn weak patterns into interview readiness.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/signup"
                  className="h-11 px-5 rounded-xl bg-[#c2410c] hover:bg-[#9a3412] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors shadow-xs"
                >
                  <span>Start Tracking Free</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>

                <button
                  type="button"
                  onClick={handleDemoStart}
                  disabled={demoLoading}
                  className="h-11 px-5 rounded-xl border border-line bg-surface hover:bg-surface-hover text-text text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                >
                  <Zap className="w-4 h-4 text-accent" aria-hidden="true" />
                  <span>{demoLoading ? 'Launching...' : 'Try Demo Workspace'}</span>
                </button>
              </div>

              {demoError && (
                <p className="text-xs text-danger font-medium" role="status">
                  {demoError}
                </p>
              )}

              <p className="text-xs font-mono text-text-secondary pt-1">
                Free forever · Blind 75 &amp; Striver packs included · Google Sign-In
              </p>
            </div>

            {/* Interactive Leitner Simulator */}
            <div className="lg:col-span-6">
              <InteractiveHeroPreview />
            </div>
          </div>
        </section>

        {/* 2. Authentic Live Product Gallery */}
        <section aria-labelledby="preview-heading" className="border-t border-line/70 py-14 sm:py-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-7">
            <div className="text-left sm:text-center max-w-xl sm:mx-auto space-y-2">
              <h2
                id="preview-heading"
                className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-text"
              >
                One cockpit. Every practice signal.
              </h2>
              <p className="text-sm text-text-secondary">
                Switch views below to inspect the live workspace across Obsidian Dark and Porcelain Light.
              </p>
            </div>

            <CockpitShowcase onTryDemo={handleDemoStart} demoLoading={demoLoading} />
          </div>
        </section>

        {/* 3. Hairline 2x2 Bento (No Repetitive Boxes) */}
        <section aria-labelledby="pillars-heading" className="border-t border-line/70 py-14 sm:py-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
            <div className="max-w-xl space-y-2">
              <h2
                id="pillars-heading"
                className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-text"
              >
                Built to outlast static spreadsheets.
              </h2>
              <p className="text-sm text-text-secondary">
                Checklists record what you touched once. DSA Tracker measures what you retain under pressure.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 rounded-2xl border border-line bg-surface overflow-hidden divide-y md:divide-y-0">
              {BENTO_PILLARS.map((item, idx) => {
                const Icon = item.icon;
                const borderModifiers = [
                  'md:border-r md:border-b border-line',
                  'md:border-b border-line',
                  'md:border-r border-line',
                  '',
                ][idx];
                return (
                  <article key={item.title} className={`p-6 sm:p-8 space-y-2.5 ${borderModifiers}`}>
                    <div className="w-8 h-8 rounded-lg bg-surface-2 border border-line flex items-center justify-center text-accent">
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <h3 className="text-base font-display font-semibold text-text">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-text-secondary leading-relaxed max-w-md">
                      {item.description}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. Hairline Curated Starter Sheets Strip */}
        <section aria-labelledby="sheets-heading" className="border-t border-line/70 py-14 sm:py-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-7">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="space-y-1.5">
                <h2
                  id="sheets-heading"
                  className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-text"
                >
                  Curated starter tracks
                </h2>
                <p className="text-sm text-text-secondary">
                  Load Blind 75, NeetCode patterns, or Striver DP &amp; Graphs in one click after signup.
                </p>
              </div>
              <span className="text-xs font-mono text-text-secondary">
                39 curated interview problems · Zero duplicates
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 rounded-2xl border border-line bg-surface divide-y md:divide-y-0 md:divide-x divide-line overflow-hidden">
              {STARTER_SHEETS_META.map((sheet) => (
                <article
                  key={sheet.id}
                  className="p-6 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-mono text-text-secondary">
                      <span>{sheet.count} Problems</span>
                      <span>
                        {sheet.difficulties.easy}E · {sheet.difficulties.medium}M · {sheet.difficulties.hard}H
                      </span>
                    </div>
                    <h3 className="text-base font-display font-bold text-text">{sheet.name}</h3>
                    <p className="text-xs text-text-secondary leading-relaxed">
                      {sheet.tagline}. {sheet.topics.slice(0, 3).join(', ')} &amp; more.
                    </p>
                  </div>

                  <Link
                    to="/signup"
                    state={{ from: { pathname: '/problems', search: `?sheet=${sheet.id}` } }}
                    className="text-xs font-mono font-semibold text-accent hover:underline inline-flex items-center gap-1.5 self-start"
                  >
                    <span>
                      Import {sheet.id === 'blind-75' ? 'Blind 75' : sheet.name.split(' ')[0]}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 5. Clean Editorial FAQ List */}
        <section aria-labelledby="faq-heading" className="border-t border-line/70 py-14 sm:py-20">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-6">
            <h2
              id="faq-heading"
              className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-text"
            >
              Common questions
            </h2>

            <div className="border-t border-line divide-y divide-line">
              {FAQS.map((faq) => (
                <details key={faq.q} name="dsa-tracker-faq" className="group py-4">
                  <summary className="list-none cursor-pointer flex items-center justify-between gap-4 text-sm sm:text-base font-medium text-text hover:text-accent transition-colors">
                    <span>{faq.q}</span>
                    <ChevronDown
                      className="w-4 h-4 shrink-0 text-text-secondary transition-transform duration-200 group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>
                  <p className="mt-2.5 text-xs sm:text-sm text-text-secondary leading-relaxed pr-6">
                    {faq.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Clean Minimal Footer */}
      <footer className="border-t border-line/80 bg-bg py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-text-secondary">
          <div className="flex items-center gap-2.5">
            <LogoMark size="xs" animated={false} />
            <span className="font-semibold text-text">DSA Tracker</span>
            <span className="hidden sm:inline">· Deliberate interview preparation</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/" className="hover:text-text transition-colors">
              Home
            </Link>
            <Link to="/signup" className="hover:text-text transition-colors">
              Create Account
            </Link>
            <Link to="/login" className="hover:text-text transition-colors">
              Sign In
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
