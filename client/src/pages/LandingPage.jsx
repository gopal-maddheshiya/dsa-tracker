import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Bot,
  CalendarClock,
  CheckCircle2,
  Code2,
  Compass,
  Moon,
  Sparkles,
  Sun,
  Target,
  Zap,
  ChevronDown,
} from 'lucide-react';
import LogoMark from '../components/common/LogoMark';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  {
    icon: CalendarClock,
    title: 'Deterministic Spaced Repetition',
    description:
      'Leitner-inspired intervals (2 days for struggled, 5 days for revisit-needed, 14 days for solved) rank every overdue problem automatically.',
  },
  {
    icon: Bot,
    title: 'Gemini AI Study Coach',
    description:
      'Analyze topic struggle ratios, solve consistency, and recall trends to get specific next-session study actions tailored to your weak spots.',
  },
  {
    icon: Code2,
    title: 'Multi-Platform Problem Bank',
    description:
      'Track LeetCode, GeeksforGeeks, CodeChef, HackerRank, and custom interview problems side by side without overwriting historical attempts.',
  },
  {
    icon: BarChart3,
    title: 'Topic Mastery & Velocity Analytics',
    description:
      'Spot weak categories like Dynamic Programming, Graphs, or Trees early using solve velocity curves, approach quality mix, and topic tables.',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Log problems and separate practice attempts',
    detail:
      'Save canonical problem metadata (title, platform, difficulty, topic tags) once, then record every practice session with solve status, duration, and notes.',
  },
  {
    step: '02',
    title: 'Follow your daily priority revision queue',
    detail:
      'DSA Tracker calculates days elapsed since your last attempt and amplifies problems you struggled on so nothing slips before interviews.',
  },
  {
    step: '03',
    title: 'Eliminate blind spots with AI analytics',
    detail:
      'Review topic struggle rates, difficulty distribution, and Gemini AI study advice to decide what to drill next.',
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
    a: 'Yes, DSA Tracker is free to use. You can create a free account, sign in with Google, or explore all 35 preloaded sample problems immediately using Try Demo Workspace.',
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
    <div className="min-h-screen bg-bg text-text flex flex-col">
      {/* Top Semantic Navigation */}
      <header className="sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <Link to="/" className="inline-flex items-center gap-2 sm:gap-2.5 group shrink-0 min-w-0">
            <LogoMark size="sm" animated={false} />
            <div className="flex flex-col min-w-0">
              <span className="font-bold text-sm tracking-tight text-text leading-tight whitespace-nowrap">
                DSA Tracker
              </span>
              <span className="hidden sm:block text-[11px] font-mono text-text-secondary leading-none mt-0.5 whitespace-nowrap">
                Spaced Repetition Prep
              </span>
            </div>
          </Link>

          <nav aria-label="Primary navigation" className="flex items-center gap-1.5 sm:gap-3 shrink-0">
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
              className="px-2.5 sm:px-3 py-2 text-xs sm:text-sm font-medium rounded-lg border border-line bg-surface hover:bg-surface-hover text-text transition-colors whitespace-nowrap"
            >
              Sign in
            </Link>
            <Link
              to="/signup"
              className="px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#c2410c] hover:bg-[#9a3412] text-white transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span className="sm:hidden">Get Started</span>
              <span className="hidden sm:inline">Get Started Free</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-14 sm:pt-16 sm:pb-20">
          <div className="max-w-3xl space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-line bg-surface text-xs font-mono text-text-secondary">
              <Sparkles className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
              <span>Free Coding Interview &amp; LeetCode Practice Cockpit</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-text leading-[1.12]">
              DSA Tracker — Master Data Structures &amp; Algorithms with Spaced Repetition
            </h1>

            <p className="text-sm sm:text-base text-text-secondary leading-relaxed max-w-2xl">
              Stop forgetting patterns you solved last month. DSA Tracker separates your problem bank
              from timestamped practice attempts, prioritizes overdue topics using a deterministic
              Leitner revision queue, and pairs real-time weakness analytics with a Gemini AI Study Coach.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/signup"
                className="h-11 px-5 rounded-xl bg-[#c2410c] hover:bg-[#9a3412] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors shadow-sm"
              >
                <span>Start Tracking Free</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>

              <button
                type="button"
                onClick={handleDemoStart}
                disabled={demoLoading}
                className="h-11 px-5 rounded-xl border border-line bg-surface hover:bg-surface-hover text-text text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
              >
                <Zap className="w-4 h-4 text-accent" aria-hidden="true" />
                <span>{demoLoading ? 'Launching Demo...' : 'Try Demo Workspace (35 Problems)'}</span>
              </button>
            </div>

            {demoError && (
              <p className="text-xs text-danger font-medium" role="status">
                {demoError}
              </p>
            )}

            <ul className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-text-secondary">
              <li className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-easy" aria-hidden="true" />
                <span>LeetCode, GeeksforGeeks, CodeChef &amp; HackerRank</span>
              </li>
              <li className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-easy" aria-hidden="true" />
                <span>2 / 5 / 14-day Leitner review intervals</span>
              </li>
              <li className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-easy" aria-hidden="true" />
                <span>Google One-Click Sign-In &amp; Offline PWA</span>
              </li>
            </ul>
          </div>
        </section>

        {/* Feature Grid */}
        <section aria-labelledby="features-heading" className="border-t border-line bg-surface/50 py-12 sm:py-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="max-w-2xl mb-8">
              <h2 id="features-heading" className="text-xl sm:text-2xl font-bold tracking-tight text-text">
                Everything You Need to Retain Coding Patterns
              </h2>
              <p className="text-sm text-text-secondary mt-1.5">
                Built around deliberate practice mechanics instead of passive spreadsheets.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
              {FEATURES.map((item) => {
                const Icon = item.icon;
                return (
                  <article
                    key={item.title}
                    className="rounded-xl border border-line bg-surface p-5 sm:p-6 space-y-2.5"
                  >
                    <div className="w-9 h-9 rounded-lg bg-surface-2 border border-line flex items-center justify-center text-text">
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <h3 className="text-base font-semibold text-text">{item.title}</h3>
                    <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
                      {item.description}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section aria-labelledby="how-heading" className="border-t border-line py-12 sm:py-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="max-w-2xl mb-8">
              <h2 id="how-heading" className="text-xl sm:text-2xl font-bold tracking-tight text-text flex items-center gap-2">
                <Compass className="w-5 h-5 text-accent" aria-hidden="true" />
                <span>How DSA Tracker Works</span>
              </h2>
              <p className="text-sm text-text-secondary mt-1.5">
                A repeatable 3-step interview prep loop engineered for long-term recall.
              </p>
            </div>

            <ol className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
              {WORKFLOW_STEPS.map((item) => (
                <li
                  key={item.step}
                  className="rounded-xl border border-line bg-surface p-5 space-y-2"
                >
                  <span className="inline-block text-xs font-mono font-semibold text-text-secondary">
                    STEP {item.step}
                  </span>
                  <h3 className="text-sm sm:text-base font-semibold text-text">{item.title}</h3>
                  <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
                    {item.detail}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Frequently Asked Questions (Matches FAQPage Schema) */}
        <section aria-labelledby="faq-heading" className="border-t border-line bg-surface/50 py-12 sm:py-16">
          <div className="max-w-4xl mx-auto px-4 sm:px-6">
            <div className="mb-7">
              <h2 id="faq-heading" className="text-xl sm:text-2xl font-bold tracking-tight text-text flex items-center gap-2">
                <Target className="w-5 h-5 text-accent" aria-hidden="true" />
                <span>Frequently Asked Questions</span>
              </h2>
              <p className="text-sm text-text-secondary mt-1.5">
                Quick answers about spaced repetition intervals, supported platforms, and AI coaching.
              </p>
            </div>

            <div className="space-y-3">
              {FAQS.map((faq) => (
                <details
                  key={faq.q}
                  name="dsa-tracker-faq"
                  className="group rounded-xl border border-line bg-surface px-5 py-4"
                >
                  <summary className="list-none cursor-pointer flex items-center justify-between gap-3 text-sm sm:text-base font-semibold text-text">
                    <span>{faq.q}</span>
                    <ChevronDown
                      className="w-4 h-4 shrink-0 text-text-secondary transition-transform duration-200 group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>
                  <p className="mt-3 text-xs sm:text-sm text-text-secondary leading-relaxed border-t border-line/60 pt-3">
                    {faq.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Crawl-friendly Semantic Footer */}
      <footer className="border-t border-line bg-bg py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-text-secondary">
          <div>
            <p className="font-semibold text-text">DSA Tracker</p>
            <p className="mt-0.5">
              Spaced repetition coding interview tracker for LeetCode, GeeksforGeeks, CodeChef &amp; HackerRank.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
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
