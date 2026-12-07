import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, FolderPlus, SearchX, RotateCw, AlertCircle, CheckCircle2, X, Layers } from 'lucide-react';
import problemsApi from '../api/problems.api';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { useSmoothScroll } from '../components/common/SmoothScrollProvider';
import ProblemStatsBar from '../components/problems/ProblemStatsBar';
import ProblemFilters from '../components/problems/ProblemFilters';
import ProblemTable from '../components/problems/ProblemTable';
import ProblemMobileList from '../components/problems/ProblemMobileList';
import ProblemFormModal from '../components/problems/ProblemFormModal';
import AttemptFormModal from '../components/problems/AttemptFormModal';
import DeleteConfirmModal from '../components/problems/DeleteConfirmModal';
import ViewLogModal from '../components/problems/ViewLogModal';
import StarterSheetModal from '../components/problems/StarterSheetModal';
import ProblemPagination from '../components/problems/ProblemPagination';

/**
 * ProblemsPage
 * Central problem management interface supporting searching, filtering,
 * interactive KPI metrics, tabular desktop & stacked mobile views,
 * CRUD actions, and attempt logging.
 */
export default function ProblemsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { refreshNotifications } = useNotifications();
  const { scrollTo } = useSmoothScroll();
  const [problems, setProblems] = useState([]);
  const [scopeProblems, setScopeProblems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [actionToast, setActionToast] = useState(null);

  // Filters state initialized from URL query parameters where present
  const [search, setSearch] = useState(() => searchParams.get('search') || '');
  const [difficulty, setDifficulty] = useState(() => searchParams.get('difficulty') || '');
  const [topic, setTopic] = useState(() => searchParams.get('topic') || '');
  const [status, setStatus] = useState(() => searchParams.get('status') || '');
  const [date, setDate] = useState(() => searchParams.get('date') || '');

  // Pagination state (chunks of 10 problems per page by default)
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(() => searchParams.get('action') === 'add');
  const [selectedSheetId, setSelectedSheetId] = useState(() => searchParams.get('sheet') || '');
  const [isSheetsOpen, setIsSheetsOpen] = useState(() => Boolean(searchParams.get('sheet')));
  const [editingProblem, setEditingProblem] = useState(null);
  const [attemptingProblem, setAttemptingProblem] = useState(null);
  const [editingAttemptData, setEditingAttemptData] = useState(null);
  const [viewingLogProblem, setViewingLogProblem] = useState(null);
  const [deletingProblem, setDeletingProblem] = useState(null);

  const lastSyncedParamsRef = useRef(searchParams.toString());
  const loadProblemsRef = useRef(null);
  const hasAutoSyncedProfilesRef = useRef(false);

  // Sync state if URL search parameters update externally (navigation / back-forward)
  useEffect(() => {
    const currentStr = searchParams.toString();
    if (currentStr === lastSyncedParamsRef.current) return;
    lastSyncedParamsRef.current = currentStr;

    setSearch(searchParams.get('search') || '');
    setTopic(searchParams.get('topic') || '');
    setDifficulty(searchParams.get('difficulty') || '');
    setStatus(searchParams.get('status') || '');
    setDate(searchParams.get('date') || '');
    if (searchParams.get('action') === 'add') setIsCreateOpen(true);
    const paramSheet = searchParams.get('sheet');
    if (paramSheet) {
      setSelectedSheetId(paramSheet);
      setIsSheetsOpen(true);
    }
  }, [searchParams]);

  // Synchronize browser URL query parameters when active filters change
  useEffect(() => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (difficulty) params.set('difficulty', difficulty);
    if (topic) params.set('topic', topic);
    if (status) params.set('status', status);
    if (date) params.set('date', date);

    const actionParam = searchParams.get('action');
    const sheetParam = searchParams.get('sheet');
    if (actionParam && isCreateOpen) params.set('action', actionParam);
    if (sheetParam && isSheetsOpen) params.set('sheet', sheetParam);

    const newStr = params.toString();
    if (newStr !== lastSyncedParamsRef.current) {
      lastSyncedParamsRef.current = newStr;
      setSearchParams(params, { replace: true });
    }
    // Intentionally omit searchParams so external URL navigations aren't overwritten by stale state
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, difficulty, topic, status, date, isCreateOpen, isSheetsOpen, setSearchParams]);

  // Auto-dismiss transient action feedback banner
  useEffect(() => {
    if (!actionToast) return;
    const timer = setTimeout(() => setActionToast(null), 3200);
    return () => clearTimeout(timer);
  }, [actionToast]);

  // Dynamic set of all discovered topics across loaded problems
  const [allKnownTopics, setAllKnownTopics] = useState(new Set());

  // Fetch problems with backend query parameters and active request tracking
  const loadProblems = useCallback(async (isCancelled = () => false, isManualRefresh = false) => {
    if (isManualRefresh) {
      setIsRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const baseQueryParams = {};
      if (search.trim()) baseQueryParams.search = search.trim();
      if (difficulty) baseQueryParams.difficulty = difficulty;
      if (topic) baseQueryParams.topic = topic;
      if (date) {
        baseQueryParams.date = date;
        baseQueryParams.tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
      }

      let filteredFetched = [];
      let scopeFetched = [];

      // Note: "not_attempted" is a UI-level filter; only send valid backend statuses
      if (status && status !== 'not_attempted') {
        const [filteredRes, scopeRes] = await Promise.all([
          problemsApi.getProblems({ ...baseQueryParams, status }),
          problemsApi.getProblems(baseQueryParams),
        ]);
        if (isCancelled()) return;
        filteredFetched = filteredRes.data?.problems || [];
        scopeFetched = scopeRes.data?.problems || [];
      } else {
        const res = await problemsApi.getProblems(baseQueryParams);
        if (isCancelled()) return;
        filteredFetched = res.data?.problems || [];
        scopeFetched = filteredFetched;
      }

      // Update known topics (prune stale topics when fetching the unfiltered repository)
      const isUnfilteredScope = !search.trim() && !difficulty && !topic && !date;
      setAllKnownTopics((prev) => {
        const next = isUnfilteredScope ? new Set() : new Set(prev);
        scopeFetched.forEach((p) => {
          if (Array.isArray(p.topics)) {
            p.topics.forEach((t) => next.add(t));
          }
        });
        return next;
      });

      setProblems(filteredFetched);
      setScopeProblems(scopeFetched);
    } catch (err) {
      if (!isCancelled()) {
        setError(err.message || 'Failed to load problems. Please try refreshing.');
      }
    } finally {
      if (!isCancelled()) {
        setLoading(false);
        setIsRefreshing(false);
      }
    }
  }, [search, difficulty, topic, status, date]);

  useEffect(() => {
    loadProblemsRef.current = loadProblems;
  }, [loadProblems]);

  useEffect(() => {
    let cancelled = false;
    loadProblems(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, [loadProblems]);

  // Background auto-sync for newly solved LeetCode & Codeforces problems (post-connection only)
  useEffect(() => {
    if (hasAutoSyncedProfilesRef.current) return;
    if (!user?.leetcodeHandle && !user?.codeforcesHandle) return;
    hasAutoSyncedProfilesRef.current = true;

    let mounted = true;
    problemsApi
      .syncProfiles()
      .then((res) => {
        if (!mounted) return;
        const added = res?.data?.syncedAttemptsCount || 0;
        if (added > 0) {
          setActionToast({
            type: 'success',
            message: `Auto-logged ${added} new ${added === 1 ? 'solve' : 'solves'} from connected profiles.`,
          });
          loadProblemsRef.current?.(() => !mounted, true);
          refreshNotifications?.();
        }
      })
      .catch(() => {
        // Silent failure: background auto-sync never blocks initial problems view
      });

    return () => {
      mounted = false;
    };
  }, [user?.leetcodeHandle, user?.codeforcesHandle, refreshNotifications]);

  // Column sorting state (default: last attempt descending)
  const [sortConfig, setSortConfig] = useState({ key: 'lastAttempt', direction: 'desc' });

  const handleSort = (columnKey) => {
    setSortConfig((prev) => {
      if (prev.key === columnKey) {
        return { key: columnKey, direction: prev.direction === 'asc' ? 'desc' : 'asc' };
      }
      return { key: columnKey, direction: columnKey === 'lastAttempt' ? 'desc' : 'asc' };
    });
  };

  // Client-side handling for "not_attempted" filter
  const filteredProblems = useMemo(() => {
    if (status === 'not_attempted') {
      return problems.filter((p) => !p.latestAttempt);
    }
    return problems;
  }, [problems, status]);

  // Client-side multi-column sorting
  const displayedProblems = useMemo(() => {
    const list = [...filteredProblems];
    const { key, direction } = sortConfig;
    const multiplier = direction === 'asc' ? 1 : -1;

    const difficultyRanks = { easy: 1, medium: 2, hard: 3 };
    const statusRanks = { not_attempted: 0, struggled: 1, revisit_needed: 2, solved: 3 };

    list.sort((a, b) => {
      if (key === 'title') {
        return multiplier * (a.title || '').localeCompare(b.title || '');
      }
      if (key === 'difficulty') {
        const diffA = difficultyRanks[a.difficulty] || 0;
        const diffB = difficultyRanks[b.difficulty] || 0;
        return multiplier * (diffA - diffB);
      }
      if (key === 'status') {
        const statusA = a.latestAttempt ? statusRanks[a.latestAttempt.status] : 0;
        const statusB = b.latestAttempt ? statusRanks[b.latestAttempt.status] : 0;
        return multiplier * (statusA - statusB);
      }
      if (key === 'lastAttempt') {
        const timeA = a.latestAttempt?.attemptedAt
          ? new Date(a.latestAttempt.attemptedAt).getTime()
          : 0;
        const timeB = b.latestAttempt?.attemptedAt
          ? new Date(b.latestAttempt.attemptedAt).getTime()
          : 0;
        return multiplier * (timeA - timeB);
      }
      return 0;
    });
    return list;
  }, [filteredProblems, sortConfig]);

  // Reset pagination to first page when filtering or sorting changes
  useEffect(() => {
    setCurrentPage(1);
  }, [search, difficulty, topic, status, date, sortConfig]);

  // Total pages and safely clamped active page
  const totalPages = Math.max(1, Math.ceil(displayedProblems.length / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  // Paginated problems chunk (10 items by default)
  const paginatedProblems = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * pageSize;
    return displayedProblems.slice(startIndex, startIndex + pageSize);
  }, [displayedProblems, safeCurrentPage, pageSize]);

  const handlePageChange = (newPage) => {
    setCurrentPage(newPage);
    if (typeof window !== 'undefined') {
      const target = document.getElementById('problems-list-section');
      if (target) {
        scrollTo(target, { offset: -84 });
      }
    }
  };

  const handlePageSizeChange = (newSize) => {
    setPageSize(newSize);
    setCurrentPage(1);
  };

  // Sorted topic list for filter selector
  const availableTopics = useMemo(() => {
    return Array.from(allKnownTopics).sort((a, b) => a.localeCompare(b));
  }, [allKnownTopics]);

  // Export current filtered problem repository to CSV
  const handleExportCsv = () => {
    if (!displayedProblems || displayedProblems.length === 0) return;

    const headers = ['Title', 'Platform', 'Difficulty', 'Topics', 'Status', 'Latest Attempt Date', 'URL'];
    const rows = displayedProblems.map((p) => {
      const statusStr = p.latestAttempt?.status || 'not_attempted';
      const dateStr = p.latestAttempt?.attemptedAt
        ? new Date(p.latestAttempt.attemptedAt).toLocaleDateString()
        : 'Never';
      const topicsStr = Array.isArray(p.topics) ? p.topics.join('; ') : '';
      return [
        `"${(p.title || '').replace(/"/g, '""')}"`,
        `"${p.platform || ''}"`,
        `"${p.difficulty || ''}"`,
        `"${topicsStr.replace(/"/g, '""')}"`,
        `"${statusStr}"`,
        `"${dateStr}"`,
        `"${p.link || ''}"`,
      ].join(',');
    });

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `dsa-problems-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setActionToast({
      message: `Exported ${displayedProblems.length} ${displayedProblems.length === 1 ? 'problem' : 'problems'} to CSV.`,
    });
  };

  // Clear all filters
  const handleClearFilters = () => {
    setSearch('');
    setDifficulty('');
    setTopic('');
    setStatus('');
    setDate('');
  };

  // CRUD Handlers
  const handleCreateSubmit = async (formData) => {
    await problemsApi.createProblem(formData);
    await loadProblems();
    refreshNotifications();
    setActionToast({ message: 'Problem added to your repository.' });
  };

  const handleEditSubmit = async (formData) => {
    if (!editingProblem) return;
    await problemsApi.updateProblem(editingProblem.id, formData);
    await loadProblems();
    refreshNotifications();
    setActionToast({ message: 'Problem details updated.' });
  };

  const handleLogAttemptSubmit = async (attemptData) => {
    if (!attemptingProblem) return;
    const isEdit = Boolean(editingAttemptData);
    if (isEdit) {
      await problemsApi.updateAttempt(attemptingProblem.id, editingAttemptData.id, attemptData);
      setEditingAttemptData(null);
    } else {
      await problemsApi.createAttempt(attemptingProblem.id, attemptData);
    }
    await loadProblems();
    refreshNotifications();
    setActionToast({ message: isEdit ? 'Practice log updated.' : 'Practice attempt logged.' });
  };

  const handleDeleteConfirm = async () => {
    if (!deletingProblem) return;
    const deletedTitle = deletingProblem.title;
    await problemsApi.deleteProblem(deletingProblem.id);
    await loadProblems();
    refreshNotifications();
    setActionToast({ message: `Deleted "${deletedTitle}".` });
  };

  const handleSheetImported = async (result) => {
    await loadProblems();
    refreshNotifications();
    if (!result) return;
    if (result.importedCount > 0) {
      setActionToast({
        message: `Imported ${result.importedCount} problems from ${result.sheetName}${
          result.skippedCount > 0 ? ` (${result.skippedCount} already tracked)` : ''
        }.`,
      });
    } else {
      setActionToast({
        message: `All ${result.totalInSheet} problems from ${result.sheetName} are already in your bank.`,
      });
    }
  };

  const handleCloseSheetsModal = () => {
    setIsSheetsOpen(false);
    setSelectedSheetId('');
    if (searchParams.get('sheet')) {
      const next = new URLSearchParams(searchParams);
      next.delete('sheet');
      lastSyncedParamsRef.current = next.toString();
      setSearchParams(next, { replace: true });
    }
  };

  const hasAnyFilterActive = Boolean(
    search.trim() || difficulty || topic || status || date
  );

  return (
    <div className="space-y-5 sm:space-y-6 pb-24 sm:pb-12 max-w-7xl mx-auto">
      {/* Standardized Page Header */}
      <div className="space-y-1.5 sm:space-y-2 border-b border-line pb-4 sm:pb-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text">
              Problems
            </h1>
            <span className="text-[11px] sm:text-xs font-mono font-medium text-muted bg-surface-2 px-2 sm:px-2.5 py-0.5 rounded-md border border-line whitespace-nowrap shrink-0">
              {scopeProblems.length}
              <span className="hidden sm:inline"> tracked</span>
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={async () => {
                setIsRefreshing(true);
                if (user?.leetcodeHandle || user?.codeforcesHandle) {
                  try {
                    const syncRes = await problemsApi.syncProfiles({ force: true });
                    const syncData = syncRes?.data || {};
                    const added = syncData.syncedAttemptsCount || 0;
                    const errPlatforms = ['leetcode', 'codeforces'].filter(
                      (k) => syncData.platforms?.[k]?.status === 'error'
                    );
                    if (added > 0) {
                      setActionToast({
                        type: 'success',
                        message: `Auto-logged ${added} new ${added === 1 ? 'solve' : 'solves'} from connected profiles.`,
                      });
                      refreshNotifications?.();
                    } else if (errPlatforms.length > 0) {
                      setActionToast({
                        type: 'error',
                        message: `Could not sync ${errPlatforms.join(' / ')} right now — check your handle in Profile.`,
                      });
                    }
                  } catch {
                    setActionToast({
                      type: 'error',
                      message: 'Unable to reach connected profile sync service.',
                    });
                  }
                }
                loadProblems(() => false, true);
              }}
              disabled={isRefreshing || loading}
              title="Refresh problem list"
              aria-label="Refresh problem list"
              className="h-9 w-9 p-0 inline-flex items-center justify-center text-text-secondary hover:text-text bg-surface-2 hover:bg-surface-hover border border-line rounded-xl transition-all active:scale-95 disabled:opacity-55 shadow-xs"
            >
              <RotateCw
                className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-accent' : ''}`}
              />
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedSheetId('');
                setIsSheetsOpen(true);
              }}
              className="h-9 inline-flex items-center gap-1.5 px-3 text-xs font-medium text-text bg-surface-2 hover:bg-surface-hover border border-line rounded-xl transition-all active:scale-95 shadow-xs"
              title="Import curated Blind 75, NeetCode & Striver starter sheets"
            >
              <Layers className="w-3.5 h-3.5 text-accent" />
              <span className="hidden sm:inline">Starter sheets</span>
              <span className="sm:hidden">Sheets</span>
            </button>

            <button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              className="h-9 inline-flex items-center gap-1.5 px-3 sm:px-4 text-xs sm:text-sm font-semibold bg-accent hover:bg-accent-hover text-white rounded-xl transition-all active:scale-95 shadow-xs whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span className="sm:hidden">Add</span>
              <span className="hidden sm:inline">Add problem</span>
            </button>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-text-secondary">
          Track, review, and revisit your DSA practice repository.
        </p>
      </div>

      {/* Action Confirmation / Error Toast */}
      {actionToast?.message && (
        <div
          role="status"
          className={`px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-2 text-xs shadow-xs ${
            actionToast.type === 'error'
              ? 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
              : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {actionToast.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span className="font-medium truncate">{actionToast.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionToast(null)}
            className="text-muted hover:text-text p-0.5 rounded transition-colors shrink-0"
            aria-label="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Repository KPI Summary Bar */}
      <ProblemStatsBar
        problems={scopeProblems}
        activeStatus={status}
        onStatusSelect={setStatus}
        loading={loading && scopeProblems.length === 0}
      />

      {/* Filter and Search Bar */}
      <ProblemFilters
        search={search}
        onSearchChange={setSearch}
        difficulty={difficulty}
        onDifficultyChange={setDifficulty}
        topic={topic}
        onTopicChange={setTopic}
        status={status}
        onStatusChange={setStatus}
        date={date}
        onDateChange={setDate}
        availableTopics={availableTopics}
        totalCount={scopeProblems.length}
        filteredCount={displayedProblems.length}
        problems={scopeProblems}
        onClearFilters={handleClearFilters}
        onExportCsv={handleExportCsv}
      />

      {/* Error Banner */}
      {error && (
        <div className="p-3.5 rounded-xl bg-danger/10 border border-danger/25 flex items-center justify-between text-xs text-danger shadow-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => loadProblems()}
            className="font-medium underline hover:no-underline ml-2"
          >
            Retry
          </button>
        </div>
      )}

      {/* Main View Area */}
      {loading ? (
        <>
          {/* Desktop Table Skeleton */}
          <div className="hidden md:block rounded-xl bg-surface border border-line overflow-hidden shadow-xs animate-pulse">
            <div className="h-10 bg-surface-2/60 border-b border-line" />
            <div className="divide-y divide-line/60">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-12 px-4 flex items-center justify-between gap-4">
                  <div className="h-3.5 bg-surface-2 rounded w-48" />
                  <div className="h-3 bg-surface-2 rounded w-16" />
                  <div className="h-3 bg-surface-2 rounded w-14" />
                  <div className="h-3 bg-surface-2 rounded w-28" />
                  <div className="h-3 bg-surface-2 rounded w-20" />
                  <div className="h-3 bg-surface-2 rounded w-16" />
                  <div className="h-6 bg-surface-2 rounded w-16" />
                </div>
              ))}
            </div>
          </div>

          {/* Mobile Card Skeleton */}
          <div className="block md:hidden space-y-3 animate-pulse">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="p-4 rounded-xl bg-surface border border-line space-y-3 shadow-xs">
                <div className="flex justify-between">
                  <div className="h-3.5 bg-surface-2 rounded w-24" />
                  <div className="h-3.5 bg-surface-2 rounded w-16" />
                </div>
                <div className="h-4 bg-surface-2 rounded w-3/4" />
                <div className="h-3 bg-surface-2 rounded w-1/2" />
              </div>
            ))}
          </div>
        </>
      ) : displayedProblems.length > 0 ? (
        <div id="problems-list-section" className="space-y-4">
          {/* Desktop Table View */}
          <div className="hidden md:block">
            <ProblemTable
              problems={paginatedProblems}
              sortConfig={sortConfig}
              onSort={handleSort}
              onLogAttempt={(p) => setAttemptingProblem(p)}
              onEditProblem={(p) => setEditingProblem(p)}
              onDeleteProblem={(p) => setDeletingProblem(p)}
              onViewLogs={(p) => setViewingLogProblem(p)}
            />
          </div>

          {/* Mobile Card List View */}
          <div className="block md:hidden">
            <ProblemMobileList
              problems={paginatedProblems}
              onLogAttempt={(p) => setAttemptingProblem(p)}
              onEditProblem={(p) => setEditingProblem(p)}
              onDeleteProblem={(p) => setDeletingProblem(p)}
              onViewLogs={(p) => setViewingLogProblem(p)}
            />
          </div>

          {/* Pagination Controls */}
          <ProblemPagination
            currentPage={safeCurrentPage}
            totalPages={totalPages}
            totalItems={displayedProblems.length}
            pageSize={pageSize}
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
          />
        </div>
      ) : hasAnyFilterActive ? (
        /* Empty State: No match for filters */
        <div className="p-12 text-center flex flex-col items-center justify-center space-y-3 specular-card rounded-2xl">
          <div className="p-3 rounded-full bg-surface-2 text-muted border border-line">
            <SearchX className="w-5 h-5 text-muted" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-text">No matching problems</h3>
            <p className="text-xs text-muted max-w-sm">
              We couldn't find any problems matching your current search or filter criteria.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClearFilters}
            className="h-8 px-3.5 inline-flex items-center justify-center text-xs font-mono font-medium text-accent bg-accent/10 hover:bg-accent/20 border border-accent/25 rounded-lg transition-all duration-150 active:scale-95 shadow-xs"
          >
            Clear all filters
          </button>
        </div>
      ) : (
        /* Empty State: No problems in database yet */
        <div className="p-16 text-center flex flex-col items-center justify-center space-y-4 specular-card rounded-2xl">
          <div className="w-12 h-12 rounded-xl bg-accent/10 text-accent border border-accent/25 flex items-center justify-center">
            <FolderPlus className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-text">No problems tracked yet</h3>
            <p className="text-xs text-muted max-w-md leading-relaxed">
              Start building your personal DSA knowledge base. Add questions you are
              solving, log repeated attempts, and track your mastery over time.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setSelectedSheetId('');
                setIsSheetsOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 h-9 text-xs font-semibold bg-accent hover:bg-accent-hover text-white rounded-lg transition-all duration-150 active:scale-95 shadow-xs"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Import starter sheet</span>
            </button>
            <button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 h-9 text-xs font-medium bg-surface-2 hover:bg-surface-hover text-text border border-line rounded-lg transition-all duration-150 active:scale-95 shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add your first problem</span>
            </button>
          </div>
        </div>
      )}

      {/* Modals */}
      <ProblemFormModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSubmit={handleCreateSubmit}
        title="Add Problem"
      />

      <ProblemFormModal
        isOpen={Boolean(editingProblem)}
        onClose={() => setEditingProblem(null)}
        onSubmit={handleEditSubmit}
        initialData={editingProblem}
        title="Edit Problem"
      />

      <AttemptFormModal
        isOpen={Boolean(attemptingProblem)}
        onClose={() => {
          setAttemptingProblem(null);
          setEditingAttemptData(null);
        }}
        onSubmit={handleLogAttemptSubmit}
        problemTitle={attemptingProblem?.title}
        initialData={editingAttemptData}
      />

      <ViewLogModal
        isOpen={Boolean(viewingLogProblem)}
        onClose={() => setViewingLogProblem(null)}
        problem={viewingLogProblem}
        onEditAttempt={(problem, attempt) => {
          setViewingLogProblem(null);
          setAttemptingProblem(problem);
          setEditingAttemptData(attempt);
        }}
        onLogNewAttempt={(problem) => {
          setViewingLogProblem(null);
          setAttemptingProblem(problem);
          setEditingAttemptData(null);
        }}
      />

      <DeleteConfirmModal
        isOpen={Boolean(deletingProblem)}
        onClose={() => setDeletingProblem(null)}
        onConfirm={handleDeleteConfirm}
        problemTitle={deletingProblem?.title}
      />

      <StarterSheetModal
        isOpen={isSheetsOpen}
        initialSheetId={selectedSheetId}
        onClose={handleCloseSheetsModal}
        onImported={handleSheetImported}
      />
    </div>
  );
}
