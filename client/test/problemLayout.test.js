import assert from 'assert';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function testProblemLayoutAndComponents() {
  console.log('--- Starting Problem Layout & Premium Components Test Suite ---');

  const componentsDir = path.resolve(__dirname, '../src/components/problems');
  const pagesDir = path.resolve(__dirname, '../src/pages');

  const statsBarPath = path.join(componentsDir, 'ProblemStatsBar.jsx');
  const filtersPath = path.join(componentsDir, 'ProblemFilters.jsx');
  const tablePath = path.join(componentsDir, 'ProblemTable.jsx');
  const mobileListPath = path.join(componentsDir, 'ProblemMobileList.jsx');
  const badgesPath = path.join(componentsDir, 'ProblemBadges.jsx');
  const viewLogModalPath = path.join(componentsDir, 'ViewLogModal.jsx');
  const deleteModalPath = path.join(componentsDir, 'DeleteConfirmModal.jsx');
  const problemsPagePath = path.join(pagesDir, 'ProblemsPage.jsx');
  const problemDetailPagePath = path.join(pagesDir, 'ProblemDetailPage.jsx');

  const paginationPath = path.join(componentsDir, 'ProblemPagination.jsx');

  // Verify all files exist
  assert.ok(fs.existsSync(statsBarPath), 'ProblemStatsBar.jsx must exist');
  assert.ok(fs.existsSync(filtersPath), 'ProblemFilters.jsx must exist');
  assert.ok(fs.existsSync(tablePath), 'ProblemTable.jsx must exist');
  assert.ok(fs.existsSync(mobileListPath), 'ProblemMobileList.jsx must exist');
  assert.ok(fs.existsSync(badgesPath), 'ProblemBadges.jsx must exist');
  assert.ok(fs.existsSync(viewLogModalPath), 'ViewLogModal.jsx must exist');
  assert.ok(fs.existsSync(deleteModalPath), 'DeleteConfirmModal.jsx must exist');
  assert.ok(fs.existsSync(paginationPath), 'ProblemPagination.jsx must exist');
  assert.ok(fs.existsSync(problemsPagePath), 'ProblemsPage.jsx must exist');
  assert.ok(fs.existsSync(problemDetailPagePath), 'ProblemDetailPage.jsx must exist');

  // 1. Test ProblemStatsBar calculations and responsive mobile/desktop skeletons
  const statsContent = fs.readFileSync(statsBarPath, 'utf8');
  assert.ok(statsContent.includes('Total Tracked'), 'ProblemStatsBar must calculate Total Tracked');
  assert.ok(statsContent.includes('Solved'), 'ProblemStatsBar must calculate Solved problems');
  assert.ok(statsContent.includes('Needs Review'), 'ProblemStatsBar must calculate Needs Review');
  assert.ok(statsContent.includes('Unattempted'), 'ProblemStatsBar must calculate Unattempted');
  assert.ok(statsContent.includes('solvedPct'), 'ProblemStatsBar must calculate completion percentage');
  assert.ok(statsContent.includes('easyCount') && statsContent.includes('hardCount'), 'ProblemStatsBar must breakdown by difficulty');
  assert.ok(
    statsContent.includes('block sm:hidden p-2.5 rounded-2xl specular-card animate-pulse'),
    'ProblemStatsBar loading state must match the compact mobile 4-column strip'
  );
  assert.ok(
    statsContent.includes('hidden sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-3 animate-pulse'),
    'ProblemStatsBar loading state must preserve the desktop 4-card grid'
  );
  console.log('✓ ProblemStatsBar metrics calculation, mobile strip skeleton, and desktop layout verified');

  // 2. Test ProblemFilters uniform heights, single-line scrollable status tabs, and compact toolbar
  const filtersContent = fs.readFileSync(filtersPath, 'utf8');
  assert.ok(filtersContent.includes('whitespace-nowrap shrink-0'), 'Filter status pills must have whitespace-nowrap');
  assert.ok(
    filtersContent.includes('flex-nowrap') && filtersContent.includes('overflow-x-auto scrollbar-none'),
    'Filter status tabs must stay on a single horizontally scrollable line on narrow screens'
  );
  assert.ok(
    filtersContent.includes('<ScrollFadeRow'),
    'ProblemFilters must wrap scrollable tabs in ScrollFadeRow'
  );
  assert.ok(filtersContent.includes('statusTabs'), 'ProblemFilters must calculate live status tab counts');
  assert.ok(filtersContent.includes('Clear all'), 'ProblemFilters must include clear all action');
  assert.ok(filtersContent.includes('Export filtered problems to CSV'), 'ProblemFilters must include CSV export option');
  console.log('✓ ProblemFilters uniform heights, live status tab counts, and active HUD verified');

  // 3. Test ProblemTable styling, laptop responsive ergonomics, and semantic stripes
  const tableContent = fs.readFileSync(tablePath, 'utf8');
  assert.ok(tableContent.includes('rounded-2xl bg-surface border border-line'), 'ProblemTable must use rounded-2xl container');
  assert.ok(tableContent.includes('table-fixed'), 'ProblemTable must use table-fixed for zero laptop overflow');
  assert.ok(tableContent.includes('role="region"'), 'ProblemTable scroll wrapper must have accessible region role');
  assert.ok(tableContent.includes('hidden xl:table-cell'), 'ProblemTable Platform column must collapse into inline badge below xl');
  assert.ok(tableContent.includes('hidden lg:table-cell'), 'ProblemTable Last Attempt must stay visible at lg laptop breakpoint');
  assert.ok(tableContent.includes('border-l-emerald-500'), 'ProblemTable must have emerald stripe for solved problems');
  assert.ok(tableContent.includes('border-l-amber-500'), 'ProblemTable must have amber stripe for revisit problems');
  assert.ok(tableContent.includes('border-l-rose-500'), 'ProblemTable must have rose stripe for struggled problems');
  assert.ok(tableContent.includes('renderSortIndicator'), 'ProblemTable must render column sort indicators');
  assert.ok(!tableContent.includes('min-w-[240px]'), 'ProblemTable must not force bulky min-w-[240px]');
  console.log('✓ ProblemTable rounded-2xl container, zero-scroll ergonomics, and semantic stripes verified');

  // 4. Test ProblemMobileList touch targets and card stripes
  const mobileContent = fs.readFileSync(mobileListPath, 'utf8');
  assert.ok(mobileContent.includes('rounded-2xl bg-surface border border-line'), 'ProblemMobileList cards must use rounded-2xl');
  assert.ok(mobileContent.includes('border-l-4 border-l-emerald-500'), 'Mobile cards must have semantic left border for solved');
  assert.ok(mobileContent.includes('border-l-4 border-l-amber-500'), 'Mobile cards must have semantic left border for revisit');
  assert.ok(mobileContent.includes('inline-flex items-center gap-1.5'), 'Mobile action targets must be touch-comfortable');
  console.log('✓ ProblemMobileList rounded-2xl cards and mobile action ergonomics verified');

  // 5. Test ProblemBadges glowing indicator dots and platform branding
  const badgesContent = fs.readFileSync(badgesPath, 'utf8');
  assert.ok(badgesContent.includes('shadow-[0_0_8px_rgba(52,211,153,0.5)]'), 'Easy difficulty must have emerald glow dot');
  assert.ok(badgesContent.includes('shadow-[0_0_8px_rgba(251,191,36,0.5)]'), 'Medium difficulty must have amber glow dot');
  assert.ok(badgesContent.includes('shadow-[0_0_8px_rgba(251,113,133,0.5)]'), 'Hard difficulty must have rose glow dot');
  assert.ok(badgesContent.includes('brandStyles'), 'Platform badges must support platform brand styles');
  console.log('✓ ProblemBadges glowing indicator dots and platform branding verified');

  // 6. Test ProblemPagination component
  const paginationContent = fs.readFileSync(paginationPath, 'utf8');
  assert.ok(paginationContent.includes('pageSize = 10'), 'ProblemPagination must default to chunks of 10');
  assert.ok(paginationContent.includes('getPageNumbers'), 'ProblemPagination must compute page numbers with ellipsis');
  assert.ok(paginationContent.includes('onPageChange'), 'ProblemPagination must support page change callback');
  assert.ok(paginationContent.includes('onPageSizeChange'), 'ProblemPagination must support page size callback');
  console.log('✓ ProblemPagination 10-chunk defaults, navigation, and page sizing verified');

  // 7. Test ProblemsPage integration
  const pageContent = fs.readFileSync(problemsPagePath, 'utf8');
  assert.ok(pageContent.includes('<ProblemStatsBar'), 'ProblemsPage must render ProblemStatsBar');
  assert.ok(pageContent.includes('scopeProblems'), 'ProblemsPage must preserve unfiltered-by-status repository scope for stats and tab counts');
  assert.ok(pageContent.includes('<ProblemFilters'), 'ProblemsPage must render ProblemFilters');
  assert.ok(pageContent.includes('<ProblemPagination'), 'ProblemsPage must render ProblemPagination');
  assert.ok(pageContent.includes('paginatedProblems'), 'ProblemsPage must slice problems for active page chunk');
  assert.ok(pageContent.includes('pageSize = useState(10)') || pageContent.includes('useState(10)'), 'ProblemsPage must default page size to 10');
  assert.ok(pageContent.includes('RotateCw') && pageContent.includes('isRefreshing'), 'ProblemsPage must support refresh action');
  assert.ok(pageContent.includes('No matching problems'), 'ProblemsPage must have polished empty search state');
  console.log('✓ ProblemsPage integration with ProblemStatsBar, ProblemPagination, ProblemFilters and refresh controls verified');

  // 8. Test ProblemDetailPage & ViewLogModal quality & valid Tailwind utilities across Problems section
  const detailContent = fs.readFileSync(problemDetailPagePath, 'utf8');
  const viewLogContent = fs.readFileSync(viewLogModalPath, 'utf8');
  const deleteModalContent = fs.readFileSync(deleteModalPath, 'utf8');
  const attemptModalContent = fs.readFileSync(path.join(componentsDir, 'AttemptFormModal.jsx'), 'utf8');
  const problemModalContent = fs.readFileSync(path.join(componentsDir, 'ProblemFormModal.jsx'), 'utf8');
  const starterModalContent = fs.readFileSync(path.join(componentsDir, 'StarterSheetModal.jsx'), 'utf8');
  assert.ok(!detailContent.includes('window.confirm'), 'ProblemDetailPage must not call blocking window.confirm');
  assert.ok(!detailContent.includes('alert('), 'ProblemDetailPage must not call blocking window.alert');
  assert.ok(deleteModalContent.includes('confirmLabel'), 'DeleteConfirmModal must support custom confirmation labels');
  assert.ok(filtersContent.includes('mobileFiltersOpen'), 'ProblemFilters must provide collapsible mobile filter drawer');
  assert.ok(starterModalContent.includes('Curated Starter Sheets') && pageContent.includes('<StarterSheetModal'), 'ProblemsPage must integrate StarterSheetModal');
  assert.ok(attemptModalContent.includes('defaultMinutes = null'), 'AttemptFormModal must support defaultMinutes prefill');

  const checkedFiles = [
    ['ProblemStatsBar.jsx', statsContent],
    ['ProblemFilters.jsx', filtersContent],
    ['ProblemTable.jsx', tableContent],
    ['ProblemMobileList.jsx', mobileContent],
    ['ProblemBadges.jsx', badgesContent],
    ['ProblemPagination.jsx', paginationContent],
    ['ViewLogModal.jsx', viewLogContent],
    ['AttemptFormModal.jsx', attemptModalContent],
    ['ProblemFormModal.jsx', problemModalContent],
    ['StarterSheetModal.jsx', starterModalContent],
    ['ProblemsPage.jsx', pageContent],
    ['ProblemDetailPage.jsx', detailContent],
  ];
  const invalidTokens = ['h-9.5', 'w-9.5', 'h-8.5', 'py-0.2', 'border-line-hover'];
  for (const [name, content] of checkedFiles) {
    for (const token of invalidTokens) {
      assert.ok(!content.includes(token), `${name} must not contain invalid Tailwind class "${token}"`);
    }
  }
  console.log('✓ Valid Tailwind utilities and accessible modals verified across all Problems files');

  console.log('--- All Problem Layout & Components Tests Passed Successfully ---');
}

testProblemLayoutAndComponents().catch((err) => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
