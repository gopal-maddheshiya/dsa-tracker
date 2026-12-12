import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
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
  Terminal,
  Activity,
  RotateCw,
  Sparkles,
  Check,
  X as XIcon,
} from 'lucide-react';
import LogoMark from '../components/common/LogoMark';
import InteractiveHeroPreview from '../components/landing/InteractiveHeroPreview';
import CockpitShowcase from '../components/landing/CockpitShowcase';
import { STARTER_SHEETS_META } from '../data/starterSheetsMeta';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

const SUPPORTED_PLATFORMS = [
  'LeetCode',
  'GeeksforGeeks',
  'CodeChef',
  'HackerRank',
  'Codeforces',
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    icon: Terminal,
    title: 'Log every attempt cleanly',
    description:
      'Record problem links, solve duration, approach tier (Optimal / Better / Brute), and syntax-highlighted code notes without overwriting past tries.',
  },
  {
    step: '02',
    icon: Activity,
    title: 'Diagnose weak topics fast',
    description:
      'Topic heatmaps, solve trends, and the Gemini AI Study Coach highlight exact friction bottlenecks across DP, Graphs, or Sliding Window.',
  },
  {
    step: '03',
    icon: RotateCw,
    title: 'Recall before retention fades',
    description:
      'Deterministic priority scoring ranks overdue problems daily, paired with a built-in focus timer and browser review alerts.',
  },
];

const SPREADSHEET_VS_TRACKER = [
  {
    label: 'Retry History',
    oldWay: 'Single "Done" checkbox overwrites how hard a problem felt',
    newWay: 'Separate timeline per attempt with duration, notes & approach quality',
  },
  {
    label: 'Revision Timing',
    oldWay: 'Manual scrolling to guess what needs another look before interviews',
    newWay: 'Automated 2 / 5 / 14-day Leitner intervals ranked by priority score',
  },
  {
    label: 'Weak Spot Signals',
    oldWay: 'Raw problem count hides which patterns quietly fail under pressure',
    newWay: 'Topic struggle heatmap + Gemini AI Study Coach next-step verdict',
  },
];

const BENTO_PILLARS = [
  {
    icon: History,
    title: 'Attempts never overwrite history',
    description:
      'Every retry is logged separately with solve status, duration, code notes, and approach quality instead of flattening progress into one spreadsheet cell.',
    meta: 'Optimal · Better · Brute · Syntax Code Notes',
  },
  {
    icon: CalendarClock,
    title: 'Deterministic 2 / 5 / 14-day recall',
    description:
      'Struggled problems return in 2 days and solved problems stretch to 14 days—ranked automatically by Leitner priority with a built-in Focus Timer.',
    meta: '2d Struggle · 5d Revisit · 14d Solved · Focus Timer',
  },
  {
    icon: Bot,
    title: 'Gemini AI Coach & 5-platform sync',
    description:
      'Sync coding handles across LeetCode, GeeksforGeeks, CodeChef, HackerRank, and Codeforces while AI diagnoses your real failure patterns.',
    meta: 'LC · GFG · CC · HR · CF · AI Study Coach',
  },
  {
    icon: Layers,
    title: 'Start populated & share progress',
    description:
      'Import Blind 75, NeetCode patterns, or Striver packs in one click—or generate high-contrast PNG progress cards to share your streak.',
    meta: 'Blind 75 · NeetCode · Striver · Share Card PNG',
  },
];

const TRACK_ACCENTS = {
  'blind-75': 'from-orange-500 to-amber-500',
  'neetcode-patterns': 'from-sky-500 to-cyan-400',
  'striver-dp-graphs': 'from-emerald-500 to-teal-400',
};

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
    a: 'You can track problems and profile stats across LeetCode, GeeksforGeeks (GfG), CodeChef, HackerRank, Codeforces, and custom sources side by side with topic tags, difficulty levels, approach quality, and solve duration.',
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
  const pageRef = useRef(null);
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState('');

  // Choreographed GPU-composited entrance & ScrollTrigger reveals across sections
  useEffect(() => {
    if (!pageRef.current || typeof window === 'undefined') return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const ctx = gsap.context(() => {
      // 1. Top reading progress hairline synchronized with Lenis smooth scroll
      gsap.to('.landing-scroll-progress', {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: pageRef.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.12,
        },
      });

      // 2. Hero subtle vertical cadence (keeps immediate legibility without opacity trap)
      gsap.from('.hero-reveal', {
        y: 12,
        duration: 0.38,
        stagger: 0.05,
        ease: 'power2.out',
        clearProps: 'transform',
      });

      // 3. Workflow timeline draw + node pop + card stagger
      gsap.from('.workflow-rail', {
        scaleX: 0,
        transformOrigin: 'left center',
        duration: 0.75,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '#workflow',
          start: 'top 84%',
          once: true,
        },
      });

      gsap.from('.workflow-node', {
        scale: 0.75,
        opacity: 0,
        duration: 0.45,
        stagger: 0.12,
        ease: 'back.out(1.6)',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '#workflow',
          start: 'top 84%',
          once: true,
        },
      });

      gsap.from('.workflow-step', {
        y: 22,
        opacity: 0,
        duration: 0.5,
        stagger: 0.1,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '#workflow',
          start: 'top 84%',
          once: true,
        },
      });

      // 4. Live Cockpit Showcase unfold
      gsap.from('.preview-frame-reveal', {
        y: 26,
        scale: 0.975,
        opacity: 0,
        duration: 0.6,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '#preview',
          start: 'top 86%',
          once: true,
        },
      });

      // 5. Spreadsheet vs Tracker rows & Capability pillars stagger
      gsap.from('.compare-row', {
        y: 16,
        opacity: 0,
        duration: 0.45,
        stagger: 0.08,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '#features',
          start: 'top 85%',
          once: true,
        },
      });

      gsap.from('.pillar-reveal', {
        y: 18,
        opacity: 0,
        duration: 0.48,
        stagger: 0.08,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.pillars-grid',
          start: 'top 88%',
          once: true,
        },
      });

      // 6. Curated Starter Tracks cascade + meter fill
      gsap.from('.track-card', {
        y: 22,
        opacity: 0,
        duration: 0.5,
        stagger: 0.1,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '#tracks',
          start: 'top 86%',
          once: true,
        },
      });

      gsap.from('.track-meter', {
        scaleX: 0,
        transformOrigin: 'left center',
        duration: 0.65,
        stagger: 0.1,
        ease: 'power2.out',
        clearProps: 'transform',
        scrollTrigger: {
          trigger: '#tracks',
          start: 'top 84%',
          once: true,
        },
      });

      // 7. FAQ accordion cascade & Closing CTA spotlight rise
      gsap.from('.faq-item', {
        y: 14,
        opacity: 0,
        duration: 0.4,
        stagger: 0.06,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '#faq',
          start: 'top 88%',
          once: true,
        },
      });

      gsap.from('.cta-spotlight', {
        y: 20,
        scale: 0.98,
        opacity: 0,
        duration: 0.55,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.cta-spotlight',
          start: 'top 90%',
          once: true,
        },
      });
    }, pageRef);

    return () => ctx.revert();
  }, []);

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
    <div ref={pageRef} className="min-h-screen bg-bg text-text flex flex-col relative overflow-x-hidden">
      {/* Studio Backdrop: Drifting Radial Glow + Subtle Masked Architectural Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[640px] overflow-hidden"
      >
        <div className="animate-orb-drift absolute -top-12 inset-x-0 h-[460px] bg-[radial-gradient(ellipse_at_top,rgba(249,115,22,0.14),transparent_65%)]" />
        <div className="absolute inset-0 opacity-35 dark:opacity-20 bg-[linear-gradient(to_right,rgba(128,128,128,0.12)_1px,transparent_1px),linear-gradient(to_bottom,rgba(128,128,128,0.12)_1px,transparent_1px)] bg-[size:36px_36px] [mask-image:radial-gradient(ellipse_at_top,black_38%,transparent_78%)]" />
      </div>

      {/* Sticky Header Navigation + Scroll Progress Beam */}
      <header className="sticky top-0 z-30 border-b border-line/80 bg-bg/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 h-[60px] sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
          <Link to="/" className="inline-flex items-center gap-2 sm:gap-2.5 shrink-0 min-w-0">
            <LogoMark size="sm" animated={false} />
            <span className="font-display font-bold text-sm sm:text-base tracking-tight text-text whitespace-nowrap">
              DSA Tracker
            </span>
          </Link>

          {/* Desktop / Laptop Quick Navigation */}
          <nav
            aria-label="Section links"
            className="hidden lg:flex items-center gap-1 text-xs font-medium text-text-secondary"
          >
            <a
              href="#workflow"
              className="px-3 py-1.5 rounded-lg hover:text-text hover:bg-surface-2/70 transition-colors"
            >
              How it works
            </a>
            <a
              href="#preview"
              className="px-3 py-1.5 rounded-lg hover:text-text hover:bg-surface-2/70 transition-colors"
            >
              Workspace
            </a>
            <a
              href="#features"
              className="px-3 py-1.5 rounded-lg hover:text-text hover:bg-surface-2/70 transition-colors"
            >
              Why it works
            </a>
            <a
              href="#tracks"
              className="px-3 py-1.5 rounded-lg hover:text-text hover:bg-surface-2/70 transition-colors"
            >
              Starter Packs
            </a>
            <a
              href="#faq"
              className="px-3 py-1.5 rounded-lg hover:text-text hover:bg-surface-2/70 transition-colors"
            >
              FAQ
            </a>
          </nav>

          <nav aria-label="Primary navigation" className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="w-9 h-9 rounded-lg border border-line bg-surface hover:bg-surface-hover text-text inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <Link
              to="/login"
              className="h-9 px-2.5 sm:px-3 text-xs sm:text-sm font-medium rounded-lg text-text-secondary hover:text-text hover:bg-surface-2 inline-flex items-center transition-colors whitespace-nowrap"
            >
              Sign in
            </Link>
            <Link
              to="/signup"
              className="btn-sheen group h-9 px-2.5 sm:px-4 text-xs sm:text-sm font-semibold rounded-lg bg-[#c2410c] hover:bg-[#9a3412] text-white transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shadow-xs"
            >
              <span>Start Free</span>
              <ArrowRight
                className="hidden sm:inline-block w-3.5 h-3.5 shrink-0 group-hover:translate-x-0.5 transition-transform"
                aria-hidden="true"
              />
            </Link>
          </nav>
        </div>

        {/* Dynamic Hairline Scroll Progress Indicator */}
        <div
          aria-hidden="true"
          className="landing-scroll-progress absolute bottom-0 inset-x-0 h-[2px] bg-gradient-to-r from-[#ea580c] via-amber-400 to-[#f97316]"
        />
      </header>

      <main className="flex-1 relative z-10">
        {/* 1. Open Editorial Hero + Interactive Simulator */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-9 pb-10 sm:pt-16 sm:pb-16 lg:pt-20 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-9 sm:gap-10 lg:gap-12">
            {/* Hero Copy */}
            <div className="lg:col-span-6 space-y-5">
              <div className="hero-reveal inline-flex items-center gap-2 text-xs font-mono text-text-secondary">
                <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse shrink-0" aria-hidden="true" />
                <span>Spaced Repetition + Gemini AI Study Coach</span>
              </div>

              <h1 className="hero-reveal font-display text-[clamp(2rem,1.4rem+2.7vw,3.4rem)] font-bold tracking-[-0.03em] text-text leading-[1.06] [text-wrap:balance]">
                DSA Tracker that schedules what you&apos;re{' '}
                <span className="animate-gradient-text text-accent bg-gradient-to-r from-[#ea580c] via-amber-400 to-[#f97316] dark:from-orange-400 dark:via-amber-300 dark:to-orange-500 bg-clip-text text-transparent">
                  about to forget.
                </span>
              </h1>

              <p className="hero-reveal text-sm sm:text-base text-text-secondary leading-relaxed max-w-xl [text-wrap:pretty]">
                Log every retry with code notes, automate 2 / 5 / 14-day Leitner reviews, and let
                Gemini AI pinpoint weak patterns before interview day.
              </p>

              {/* Side-by-Side CTAs on both Phone & Laptop */}
              <div className="hero-reveal grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-3 pt-1">
                <Link
                  to="/signup"
                  className="btn-sheen group h-11 px-2 sm:px-5 rounded-xl bg-gradient-to-b from-[#ea580c] to-[#c2410c] hover:from-[#c2410c] hover:to-[#9a3412] text-white text-[11px] sm:text-sm font-semibold inline-flex items-center justify-center gap-1 sm:gap-2 transition-all shadow-[0_6px_18px_-4px_rgba(234,88,12,0.45)] min-w-0"
                >
                  <span className="truncate">Start Tracking Free</span>
                  <ArrowRight
                    className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 group-hover:translate-x-0.5 transition-transform"
                    aria-hidden="true"
                  />
                </Link>

                <button
                  type="button"
                  onClick={handleDemoStart}
                  disabled={demoLoading}
                  className="group h-11 px-2 sm:px-5 rounded-xl border border-line bg-surface hover:bg-surface-hover text-text text-[11px] sm:text-sm font-medium inline-flex items-center justify-center gap-1 sm:gap-2 transition-colors cursor-pointer disabled:opacity-60 min-w-0"
                >
                  <Zap
                    className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-accent shrink-0 group-hover:scale-110 transition-transform"
                    aria-hidden="true"
                  />
                  <span className="truncate">
                    {demoLoading ? 'Launching...' : 'Try Demo Workspace'}
                  </span>
                </button>
              </div>

              {demoError && (
                <p className="text-xs text-danger font-medium" role="status">
                  {demoError}
                </p>
              )}

              {/* Supported Platforms Editorial Strip */}
              <div className="hero-reveal pt-4 border-t border-line/60 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] font-mono text-text-secondary">
                <span className="uppercase tracking-wider text-text/70">Syncs with</span>
                {SUPPORTED_PLATFORMS.map((platform) => (
                  <span key={platform} className="inline-flex items-center gap-1.5">
                    <span className="w-1 h-1 rounded-full bg-accent/70" aria-hidden="true" />
                    <span>{platform}</span>
                  </span>
                ))}
              </div>
            </div>

            {/* Interactive Leitner Simulator */}
            <div className="hero-reveal lg:col-span-6">
              <InteractiveHeroPreview />
            </div>
          </div>
        </section>

        {/* 2. Connected Interview Prep Timeline (#workflow) */}
        <section
          id="workflow"
          aria-labelledby="workflow-heading"
          className="scroll-mt-20 border-t border-line/70 py-14 sm:py-20"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div className="space-y-1.5">
                <span className="text-[11px] font-mono uppercase tracking-wider text-accent font-semibold">
                  Interview Prep Loop
                </span>
                <h2
                  id="workflow-heading"
                  className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-text [text-wrap:balance]"
                >
                  Log, diagnose, and recall in one tight cycle.
                </h2>
              </div>
              <span className="text-xs font-mono text-text-secondary">
                3 steps · Zero spreadsheet maintenance
              </span>
            </div>

            {/* Vertical connected rail on Phone, Horizontal animated timeline on Laptop */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-10 relative">
              <div
                aria-hidden="true"
                className="workflow-rail hidden md:block absolute top-4 left-4 right-1/3 h-px bg-gradient-to-r from-accent/70 via-line to-line"
              />

              {WORKFLOW_STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <article
                    key={item.step}
                    className="workflow-step relative pl-12 md:pl-0 md:pt-12 border-l md:border-l-0 border-line md:space-y-2.5 space-y-1.5"
                  >
                    <div className="workflow-node absolute left-[-17px] top-0 md:left-0 w-8 h-8 rounded-full bg-bg border-2 border-accent/75 flex items-center justify-center text-accent shadow-xs">
                      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                    </div>

                    <div className="text-[11px] font-mono font-semibold text-accent uppercase tracking-wider">
                      Step {item.step}
                    </div>
                    <h3 className="text-base font-display font-semibold text-text">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-text-secondary leading-relaxed [text-wrap:pretty]">
                      {item.description}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3. Authentic Live Product Gallery (#preview) */}
        <section
          id="preview"
          aria-labelledby="preview-heading"
          className="scroll-mt-20 border-t border-line/70 py-14 sm:py-20"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-7">
            <div className="text-left sm:text-center max-w-xl sm:mx-auto space-y-2">
              <h2
                id="preview-heading"
                className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-text [text-wrap:balance]"
              >
                One cockpit. Every practice signal.
              </h2>
              <p className="text-xs sm:text-sm text-text-secondary [text-wrap:pretty]">
                Switch views below to inspect the live workspace across Obsidian Dark and Porcelain Light.
              </p>
            </div>

            <div className="preview-frame-reveal">
              <CockpitShowcase onTryDemo={handleDemoStart} demoLoading={demoLoading} />
            </div>
          </div>
        </section>

        {/* 4. Visual Comparison + Open Feature Pillars (#features) */}
        <section
          id="features"
          aria-labelledby="pillars-heading"
          className="scroll-mt-20 border-t border-line/70 py-14 sm:py-20"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
              {/* Left Heading */}
              <div className="lg:col-span-5 space-y-3">
                <span className="text-[11px] font-mono uppercase tracking-wider text-accent font-semibold">
                  Why Not Spreadsheets
                </span>
                <h2
                  id="pillars-heading"
                  className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-text [text-wrap:balance]"
                >
                  Built to outlast static spreadsheets.
                </h2>
                <p className="text-xs sm:text-sm text-text-secondary leading-relaxed [text-wrap:pretty]">
                  Checklists record what you touched once. DSA Tracker measures what you retain under pressure and surfaces weak patterns automatically.
                </p>
              </div>

              {/* Right: Clean Unboxed Contrast Table */}
              <div className="lg:col-span-7 divide-y divide-line border-y border-line">
                {SPREADSHEET_VS_TRACKER.map((row) => (
                  <div key={row.label} className="compare-row py-4 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 items-start">
                    <div className="sm:col-span-3 text-xs font-mono font-semibold text-text">
                      {row.label}
                    </div>
                    <div className="sm:col-span-4 flex items-start gap-1.5 text-xs text-text-secondary">
                      <XIcon className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" aria-hidden="true" />
                      <span className="leading-relaxed">{row.oldWay}</span>
                    </div>
                    <div className="sm:col-span-5 flex items-start gap-1.5 text-xs text-text">
                      <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" aria-hidden="true" />
                      <span className="leading-relaxed font-medium">{row.newWay}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Open 2x2 Capability Pillars */}
            <div className="pillars-grid grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8 pt-2">
              {BENTO_PILLARS.map((item) => {
                const Icon = item.icon;
                return (
                  <article
                    key={item.title}
                    className="pillar-reveal space-y-2 border-l-2 border-line pl-5 hover:border-accent transition-colors"
                  >
                    <div className="flex items-center gap-2.5 text-accent">
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <h3 className="text-base font-display font-semibold text-text">
                        {item.title}
                      </h3>
                    </div>
                    <p className="text-xs sm:text-sm text-text-secondary leading-relaxed max-w-md [text-wrap:pretty]">
                      {item.description}
                    </p>
                    <p className="text-[11px] font-mono text-text-secondary/90 pt-0.5">
                      {item.meta}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* 5. Curated Starter Tracks (#tracks) */}
        <section
          id="tracks"
          aria-labelledby="sheets-heading"
          className="scroll-mt-20 border-t border-line/70 py-14 sm:py-20"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-7">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="space-y-1.5">
                <h2
                  id="sheets-heading"
                  className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-text [text-wrap:balance]"
                >
                  Curated starter tracks
                </h2>
                <p className="text-xs sm:text-sm text-text-secondary [text-wrap:pretty]">
                  Load Blind 75, NeetCode patterns, or Striver DP &amp; Graphs in one click after signup.
                </p>
              </div>
              <span className="text-xs font-mono text-text-secondary">
                39 curated interview problems · Zero duplicates
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
              {STARTER_SHEETS_META.map((sheet) => {
                const total = sheet.count || 1;
                const easyPct = (sheet.difficulties.easy / total) * 100;
                const medPct = (sheet.difficulties.medium / total) * 100;
                const hardPct = (sheet.difficulties.hard / total) * 100;
                const barGradient = TRACK_ACCENTS[sheet.id] || 'from-orange-500 to-amber-500';

                return (
                  <article
                    key={sheet.id}
                    className="track-card rounded-2xl border border-line bg-surface shadow-sm dark:shadow-none overflow-hidden flex flex-col justify-between hover:border-accent/45 hover:-translate-y-0.5 transition-all duration-200"
                  >
                    <div className={`h-1 w-full bg-gradient-to-r ${barGradient}`} aria-hidden="true" />

                    <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-5">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-text-secondary">
                          <span className="text-text font-semibold">{sheet.count} Problems</span>
                          <span>
                            {sheet.difficulties.easy}E · {sheet.difficulties.medium}M · {sheet.difficulties.hard}H
                          </span>
                        </div>

                        {/* Animated Difficulty Mix Proportion Bar */}
                        <div className="track-meter h-1 rounded-full bg-surface-2 overflow-hidden flex gap-0.5" aria-hidden="true">
                          <div className="bg-emerald-500 h-full" style={{ width: `${easyPct}%` }} />
                          <div className="bg-amber-500 h-full" style={{ width: `${medPct}%` }} />
                          <div className="bg-rose-500 h-full" style={{ width: `${hardPct}%` }} />
                        </div>

                        <div className="space-y-1">
                          <h3 className="text-base font-display font-bold text-text">{sheet.name}</h3>
                          <p className="text-xs text-text-secondary leading-relaxed [text-wrap:pretty]">
                            {sheet.tagline}. {sheet.topics.slice(0, 3).join(', ')} &amp; more.
                          </p>
                        </div>

                        <p className="text-[11px] font-mono text-text-secondary/90 pt-2 border-t border-line/60">
                          Includes: {sheet.previewTitles.slice(0, 3).join(' · ')}
                        </p>
                      </div>

                      <Link
                        to="/signup"
                        state={{ from: { pathname: '/problems', search: `?sheet=${sheet.id}` } }}
                        className="group min-h-[36px] text-xs font-mono font-semibold text-accent hover:underline inline-flex items-center gap-1.5 self-start"
                      >
                        <span>
                          Import {sheet.id === 'blind-75' ? 'Blind 75' : sheet.name.split(' ')[0]}
                        </span>
                        <ArrowRight
                          className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform"
                          aria-hidden="true"
                        />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* 6. 2-Column Editorial FAQ on Laptop, Clean Accordion on Phone (#faq) */}
        <section
          id="faq"
          aria-labelledby="faq-heading"
          className="scroll-mt-20 border-t border-line/70 py-14 sm:py-20"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            <div className="lg:col-span-4 space-y-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-accent font-semibold">
                FAQ
              </span>
              <h2
                id="faq-heading"
                className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-text [text-wrap:balance]"
              >
                Common questions
              </h2>
              <p className="text-xs sm:text-sm text-text-secondary [text-wrap:pretty]">
                Everything you need to know about spaced repetition intervals, supported coding platforms, and free access.
              </p>
            </div>

            <div className="lg:col-span-8 border-t border-line divide-y divide-line">
              {FAQS.map((faq) => (
                <details key={faq.q} name="dsa-tracker-faq" className="faq-item group py-3.5 sm:py-4">
                  <summary className="list-none cursor-pointer min-h-[44px] flex items-center justify-between gap-4 text-sm sm:text-base font-medium text-text hover:text-accent transition-colors">
                    <span>{faq.q}</span>
                    <ChevronDown
                      className="w-4 h-4 shrink-0 text-text-secondary transition-transform duration-200 group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>
                  <p className="mt-2 text-xs sm:text-sm text-text-secondary leading-relaxed pr-4 sm:pr-6 [text-wrap:pretty]">
                    {faq.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* 7. Open Conversion Spotlight */}
        <section aria-labelledby="cta-heading" className="border-t border-line/70 py-14 sm:py-20 relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-[radial-gradient(ellipse_at_bottom,rgba(249,115,22,0.12),transparent_70%)]"
          />
          <div className="cta-spotlight max-w-2xl mx-auto px-4 sm:px-6 text-center space-y-5 relative">
            <div className="inline-flex items-center gap-1.5 text-xs font-mono text-accent font-semibold">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Ready in 30 seconds</span>
            </div>
            <h2
              id="cta-heading"
              className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-text [text-wrap:balance]"
            >
              Stop forgetting problems you already solved once.
            </h2>
            <p className="text-xs sm:text-sm text-text-secondary [text-wrap:pretty]">
              Start with Blind 75 or explore the preloaded 35-problem demo workspace right now.
            </p>

            {/* Side-by-Side CTAs on both Phone & Laptop */}
            <div className="grid grid-cols-2 sm:inline-flex items-center gap-2 sm:gap-3 pt-1">
              <Link
                to="/signup"
                className="btn-sheen group h-11 px-2 sm:px-5 rounded-xl bg-gradient-to-b from-[#ea580c] to-[#c2410c] hover:from-[#c2410c] hover:to-[#9a3412] text-white text-[11px] sm:text-sm font-semibold inline-flex items-center justify-center gap-1 sm:gap-2 transition-all shadow-[0_6px_18px_-4px_rgba(234,88,12,0.45)] min-w-0"
              >
                <span className="truncate">Create Free Account</span>
                <ArrowRight
                  className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 group-hover:translate-x-0.5 transition-transform"
                  aria-hidden="true"
                />
              </Link>
              <button
                type="button"
                onClick={handleDemoStart}
                disabled={demoLoading}
                className="group h-11 px-2 sm:px-5 rounded-xl border border-line bg-surface hover:bg-surface-hover text-text text-[11px] sm:text-sm font-medium inline-flex items-center justify-center gap-1 sm:gap-2 transition-colors cursor-pointer disabled:opacity-60 min-w-0"
              >
                <Zap
                  className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-accent shrink-0 group-hover:scale-110 transition-transform"
                  aria-hidden="true"
                />
                <span className="truncate">
                  {demoLoading ? 'Launching...' : 'Try Demo Workspace'}
                </span>
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Studio Multi-Column Footer */}
      <footer className="border-t border-line bg-surface/60 py-8 sm:py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-6 sm:gap-8 text-xs text-text-secondary">
          <div className="lg:col-span-5 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <LogoMark size="xs" animated={false} />
              <span className="font-display font-bold text-sm text-text">DSA Tracker</span>
            </div>
            <p className="leading-relaxed max-w-sm [text-wrap:pretty]">
              Deliberate spaced repetition, multi-platform profile sync, and Gemini AI prep insights built for serious coding interview preparation.
            </p>
          </div>

          <div className="lg:col-span-4 space-y-2">
            <div className="font-mono font-semibold uppercase tracking-wider text-[11px] text-text">
              Workspace
            </div>
            <div className="grid grid-cols-2 gap-y-2 gap-x-4">
              <a href="#workflow" className="hover:text-text transition-colors">
                How it works
              </a>
              <a href="#preview" className="hover:text-text transition-colors">
                Live Preview
              </a>
              <a href="#features" className="hover:text-text transition-colors">
                Why it works
              </a>
              <a href="#tracks" className="hover:text-text transition-colors">
                Starter Packs
              </a>
              <a href="#faq" className="hover:text-text transition-colors">
                FAQ
              </a>
            </div>
          </div>

          <div className="lg:col-span-3 space-y-2">
            <div className="font-mono font-semibold uppercase tracking-wider text-[11px] text-text">
              Account
            </div>
            <div className="flex flex-col gap-2 items-start">
              <Link to="/signup" className="hover:text-text transition-colors">
                Create Free Account
              </Link>
              <Link to="/login" className="hover:text-text transition-colors">
                Sign In
              </Link>
              <button
                type="button"
                onClick={handleDemoStart}
                disabled={demoLoading}
                className="text-accent font-mono font-semibold hover:underline cursor-pointer disabled:opacity-60"
              >
                {demoLoading ? 'Launching Demo...' : 'Open Demo Workspace'}
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
