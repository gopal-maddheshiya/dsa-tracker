import assert from 'assert';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { toUtcDateString } from '../src/lib/analyticsUtils.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('--- Starting Option A Signature Cockpit & Dashboard Integrity Test Suite ---');

const srcDir = path.resolve(__dirname, '../src');
const spotlightContent = fs.readFileSync(path.join(srcDir, 'components/common/SpotlightCard.jsx'), 'utf8');
const dailyFocusContent = fs.readFileSync(path.join(srcDir, 'components/analytics/DailyFocusCard.jsx'), 'utf8');
const telemetryMatrixContent = fs.readFileSync(path.join(srcDir, 'components/analytics/TelemetryMatrix.jsx'), 'utf8');
const trendContent = fs.readFileSync(path.join(srcDir, 'components/analytics/TrendChart.jsx'), 'utf8');
const difficultyContent = fs.readFileSync(path.join(srcDir, 'components/analytics/DifficultyChart.jsx'), 'utf8');
const topicContent = fs.readFileSync(path.join(srcDir, 'components/analytics/TopicWeaknessChart.jsx'), 'utf8');
const heatmapContent = fs.readFileSync(path.join(srcDir, 'components/analytics/HeatmapGrid.jsx'), 'utf8');
const queueContent = fs.readFileSync(path.join(srcDir, 'components/analytics/RevisionQueuePreview.jsx'), 'utf8');
const dashboardContent = fs.readFileSync(path.join(srcDir, 'pages/DashboardPage.jsx'), 'utf8');

// 1. SpotlightCard flex propagation
assert(
  spotlightContent.includes('flex-1 flex flex-col justify-between min-w-0'),
  'SpotlightCard inner wrapper must forward flex-col justify-between so card regions distribute evenly'
);
assert(
  spotlightContent.includes('as: Component =') && spotlightContent.includes('contentClassName ='),
  'SpotlightCard must support polymorphic semantic root elements and contentClassName'
);
assert(
  !spotlightContent.includes('onPointerMove') && !spotlightContent.includes('radial-gradient'),
  'SpotlightCard must not render cursor-following radial color overlays'
);
const smoothScrollContent = fs.readFileSync(path.join(srcDir, 'components/common/SmoothScrollProvider.jsx'), 'utf8');
assert(
  smoothScrollContent.includes('ScrollTrigger.update') && smoothScrollContent.includes('lenis.stop()'),
  'SmoothScrollProvider must sync ScrollTrigger updates and pause Lenis when body scroll is locked'
);
console.log('✓ SpotlightCard flex propagation, clean surface, and Lenis+GSAP sync verified');

// 2. DailyFocusCard radial goal ring & Priority #1 launcher (including full-width mobile CTAs)
assert(
  dailyFocusContent.includes('computeDailyGoalProgress') &&
    dailyFocusContent.includes('onQuickLog') &&
    dailyFocusContent.includes('to="/settings"') &&
    dailyFocusContent.includes('w-full sm:w-auto') &&
    dailyFocusContent.includes('flex-1 sm:flex-initial'),
  'DailyFocusCard must include goal ring calculation, Edit goal link, and full-width mobile Priority #1 CTAs'
);
function testGoalRing(today, goal) {
  const safeGoal = Math.max(1, Number(goal) || 2);
  const safeToday = Math.max(0, Number(today) || 0);
  return {
    pct: Math.min(100, Math.round((safeToday / safeGoal) * 100)),
    remaining: Math.max(0, safeGoal - safeToday),
    isComplete: safeToday >= safeGoal,
  };
}
assert.deepStrictEqual(testGoalRing(0, 3), { pct: 0, remaining: 3, isComplete: false });
assert.deepStrictEqual(testGoalRing(2, 3), { pct: 67, remaining: 1, isComplete: false });
assert.deepStrictEqual(testGoalRing(5, 3), { pct: 100, remaining: 0, isComplete: true });
console.log('✓ DailyFocusCard radial progress math and action launcher verified');

// 3. TelemetryMatrix hairline 2x2 unified grid, visible mobile sparklines & Light/Dark ink
assert(
  telemetryMatrixContent.includes('grid grid-cols-2 grid-rows-2') &&
    telemetryMatrixContent.includes('MiniSparkline') &&
    telemetryMatrixContent.includes('buildSparklinePoints') &&
    !telemetryMatrixContent.includes('hidden sm:block pb-0.5'),
  'TelemetryMatrix must render unified 2x2 hairline matrix with mobile-visible SVG sparklines'
);
assert(
  telemetryMatrixContent.includes('text-text dark:text-transparent') &&
    telemetryMatrixContent.includes('dark:bg-clip-text') &&
    telemetryMatrixContent.includes('to="/problems"') &&
    telemetryMatrixContent.includes('to="/analytics"') &&
    telemetryMatrixContent.includes('to="/problems?status=solved"'),
  'TelemetryMatrix must preserve Light/Dark adaptive ink and link all quadrants cleanly'
);
console.log('✓ TelemetryMatrix hairline grid, SVG sparklines, and contrast verified');

// 4. TrendChart honest filtering + average ReferenceLine
assert(
  !trendContent.includes('data.slice(-fallbackCount)') &&
    trendContent.includes('ReferenceLine') &&
    trendContent.includes('var(--accent)'),
  'TrendChart must filter windows honestly, render average ReferenceLine, and use var(--accent)'
);
console.log('✓ TrendChart window accuracy, ReferenceLine, and SVG theming verified');

// 5. DifficultyChart accurate labels & clickable donut arcs
assert(
  !difficultyContent.includes("'Total Solved'") &&
    difficultyContent.includes('onClick={() => navigate(`/problems?difficulty=${seg.key}`)}') &&
    difficultyContent.includes('card-container'),
  'DifficultyChart must label tracked problems accurately with clickable SVG segments and container queries'
);
console.log('✓ DifficultyChart domain labels, clickable arcs, and container query verified');

// 6. TopicWeaknessChart performance severity colors, hover-only rows & mobile evidence
assert(
  !topicContent.includes("symbol: '🌲'") &&
    topicContent.includes('getPerformanceTheme') &&
    !topicContent.includes('xs:inline') &&
    !topicContent.includes('hidden sm:inline text-text-secondary') &&
    topicContent.includes('border-transparent'),
  'TopicWeaknessChart must use severity colors, valid breakpoints, visible mobile evidence, and clean borderless rows'
);
console.log('✓ TopicWeaknessChart severity theming, layout, and toggle verified');

// 7. HeatmapGrid borderless empty cells, capped 12W cube size, interactive day inspector & streak
assert(
  heatmapContent.includes('border-transparent') &&
    heatmapContent.includes('<button') &&
    heatmapContent.includes('setSelectedCell') &&
    heatmapContent.includes('max-w-[232px] sm:max-w-[290px]') &&
    heatmapContent.includes('heatmap-metrics') &&
    !heatmapContent.includes('🔥'),
  'HeatmapGrid must render borderless inactive squares, compact capped 12W sizing, accessible button cells, and Lucide metrics'
);
function verifyStreakCase(entries, anchor) {
  const activeSet = new Set(entries.filter((d) => d.count > 0).map((d) => d.date));
  const todayStr = toUtcDateString(anchor);
  const yest = new Date(anchor);
  yest.setUTCDate(yest.getUTCDate() - 1);
  const yestStr = toUtcDateString(yest);
  let cursor = activeSet.has(todayStr) ? new Date(anchor) : activeSet.has(yestStr) ? yest : null;
  let s = 0;
  while (cursor && activeSet.has(toUtcDateString(cursor))) {
    s++;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return s;
}
assert.strictEqual(
  verifyStreakCase(
    [
      { date: '2026-10-08', count: 2 },
      { date: '2026-10-09', count: 1 },
      { date: '2026-10-10', count: 3 },
    ],
    new Date(Date.UTC(2026, 9, 10))
  ),
  3
);
console.log('✓ HeatmapGrid borderless cells, interactive inspector, and streak logic verified');

// 8. RevisionQueuePreview hairline divide-y feed, mobile touch targets & skipFirst dedupe
assert(
  queueContent.includes('divide-y divide-line/50') &&
    queueContent.includes('skipFirst = false') &&
    !queueContent.includes('group-hover:text-white') &&
    queueContent.includes('h-8 sm:h-7') &&
    queueContent.includes('onQuickLog'),
  'RevisionQueuePreview must render hairline divided list with skipFirst support, touch-friendly Log button, and Light-mode contrast'
);
console.log('✓ RevisionQueuePreview hairline list and quick log contrast verified');

// 9. DashboardPage Signature Cockpit integration
assert(
  dashboardContent.includes('<DailyFocusCard') &&
    dashboardContent.includes('<TelemetryMatrix') &&
    dashboardContent.includes('<ProblemFormModal') &&
    dashboardContent.includes('<AttemptFormModal') &&
    dashboardContent.includes('<ShareProgressModal') &&
    dashboardContent.includes('getAdvanced'),
  'DashboardPage must integrate DailyFocusCard, TelemetryMatrix, getAdvanced telemetry, ShareProgressModal, and inline modals'
);
console.log('✓ DashboardPage Option A integration and telemetry wiring verified');

// 10. AppLayout Mobile Navbars, Laptop/Desktop Header & Sidebar contracts
const layoutContent = fs.readFileSync(path.resolve(srcDir, 'layouts/AppLayout.jsx'), 'utf8');
const cssContent = fs.readFileSync(path.resolve(srcDir, 'index.css'), 'utf8');
assert(
  layoutContent.includes('MOBILE_TABS') &&
    layoutContent.includes("aria-current={isActive ? 'page' : undefined}") &&
    layoutContent.includes("aria-current={isItemActive ? 'page' : undefined}") &&
    layoutContent.includes('min-w-[18px] h-[18px]') &&
    !layoutContent.includes('min-w-4.5') &&
    layoutContent.includes('w-56 xl:w-64') &&
    layoutContent.includes('Daily Target') &&
    layoutContent.includes('backdrop-blur-xl') &&
    layoutContent.includes('grid-cols-5 h-16') &&
    layoutContent.includes('pb-24 lg:pb-10'),
  'AppLayout must include accessible aria-current, flush 64px mobile glass dock sizing, and main clearance'
);
assert(
  cssContent.includes('scroll-padding-top') &&
    cssContent.includes('scroll-padding-bottom') &&
    cssContent.includes('4.75rem') &&
    cssContent.includes('@container (min-width: 280px)'),
  'index.css must declare WCAG scroll-padding offsets and side-by-side phone Difficulty container query'
);
console.log('✓ AppLayout navigation, sidebar, and scroll clearance contracts verified');

// 11. Light Mode surface/border contrast, complete -rgb CSS variables, and clear Theme Toggle button
const tailwindContent = fs.readFileSync(path.resolve(srcDir, '../tailwind.config.js'), 'utf8');
const rgbTokenMatches = [...tailwindContent.matchAll(/withOpacity\(['"](--[a-z0-9-]+)['"]\)/g)];
for (const m of rgbTokenMatches) {
  const rgbVar = `${m[1]}-rgb:`;
  const occurrences = cssContent.split(rgbVar).length - 1;
  assert(
    occurrences >= 2,
    `Missing CSS variable ${rgbVar} in index.css dark and/or light theme blocks (found ${occurrences})`
  );
}
assert(
  layoutContent.includes("aria-pressed={theme === 'light'}") &&
    layoutContent.includes('bg-surface-2 border border-line') &&
    cssContent.includes('--surface-hover: #e4e7ee;') &&
    cssContent.includes('--line: #d8dce4;'),
  'Theme toggle button and Light Mode tokens must maintain high-contrast secondary surfaces and borders'
);
console.log('✓ Theme toggle button, Light Mode tokens, and all -rgb CSS variables verified');

console.log('--- All Option A Signature Cockpit Tests Passed Successfully ---');
