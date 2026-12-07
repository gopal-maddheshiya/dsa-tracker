import React, { useState, useEffect, useRef } from 'react';
import { X, Loader2, Link as LinkIcon, Sparkles, CheckCircle2 } from 'lucide-react';
import FormAlert from '../common/FormAlert';
import { PLATFORM_NAMES } from './ProblemBadges';
import { problemsApi } from '../../api/problems.api';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { animateDialogEntrance } from '../../lib/motion.js';

const PLATFORMS = ['leetcode', 'gfg', 'codechef', 'hackerrank', 'other'];
const DIFFICULTIES = ['easy', 'medium', 'hard'];

/**
 * ProblemFormModal
 * Modal dialog for creating or editing a problem in the practice workspace.
 */
export default function ProblemFormModal({
  isOpen,
  onClose,
  onSubmit,
  initialData = null,
  title = 'Add Problem',
}) {
  const [formData, setFormData] = useState({
    title: '',
    platform: 'leetcode',
    link: '',
    difficulty: 'easy',
    topics: '',
  });

  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [fetchingMeta, setFetchingMeta] = useState(false);
  const [metaSuccessMsg, setMetaSuccessMsg] = useState(null);
  const [metaErrorMsg, setMetaErrorMsg] = useState(null);
  const metaTimerRef = useRef(null);
  const metaFetchSeqRef = useRef(0);
  const isOpenRef = useRef(isOpen);
  isOpenRef.current = isOpen;
  const dialogRef = useRef(null);

  useFocusTrap(dialogRef, isOpen);

  useEffect(() => {
    return () => {
      if (metaTimerRef.current) clearTimeout(metaTimerRef.current);
    };
  }, []);

  // Populate data when editing or reset when adding
  useEffect(() => {
    if (initialData) {
      setFormData({
        title: initialData.title || '',
        platform: initialData.platform || 'leetcode',
        link: initialData.link || '',
        difficulty: initialData.difficulty || 'easy',
        topics: Array.isArray(initialData.topics)
          ? initialData.topics.join(', ')
          : '',
      });
    } else {
      setFormData({
        title: '',
        platform: 'leetcode',
        link: '',
        difficulty: 'easy',
        topics: '',
      });
    }
    setError(null);
    setFieldErrors({});
    setMetaSuccessMsg(null);
    setMetaErrorMsg(null);
    setFetchingMeta(false);
    metaFetchSeqRef.current += 1;
    if (isOpen) {
      return animateDialogEntrance(dialogRef.current);
    }
  }, [initialData, isOpen]);

  // Lock body scroll when modal is open and restore on close/unmount
  useEffect(() => {
    if (isOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isOpen]);

  // Handle escape key to close
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen && !loading) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, loading, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    const newFieldErrors = {};

    // Validation
    const cleanTitle = formData.title.trim();
    if (!cleanTitle) {
      newFieldErrors.title = 'Problem title is required';
    }

    const cleanLink = formData.link.trim();
    if (!cleanLink || !/^https?:\/\/.+/i.test(cleanLink)) {
      newFieldErrors.link = 'Please provide a valid problem URL starting with http:// or https://';
    }

    const parsedTopics = formData.topics
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    if (parsedTopics.length === 0) {
      newFieldErrors.topics = 'Please specify at least one topic (e.g. Array, Dynamic Programming)';
    }

    if (Object.keys(newFieldErrors).length > 0) {
      setFieldErrors(newFieldErrors);
      setError('Please resolve the highlighted fields below.');
      return;
    }

    setFieldErrors({});
    setLoading(true);
    try {
      await onSubmit({
        title: cleanTitle,
        platform: formData.platform,
        link: cleanLink,
        difficulty: formData.difficulty,
        topics: parsedTopics,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save problem. Please check your inputs.');
    } finally {
      setLoading(false);
    }
  };

  const parsedTopicList = formData.topics
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  // Common topics for rapid tagging
  const SUGGESTED_TOPICS = [
    'Array',
    'String',
    'Hash Table',
    'Dynamic Programming',
    'Tree',
    'Binary Search',
    'Two Pointers',
    'Graph',
    'Stack',
    'Heap',
    'Sliding Window',
    'Greedy',
  ];

  // Smart URL parsing helper
  const handleUrlChange = (url) => {
    if (fieldErrors.link) {
      setFieldErrors((prev) => ({ ...prev, link: undefined }));
    }
    let nextPlatform = formData.platform;
    let nextTitle = formData.title;

    try {
      const trimmed = url.trim();
      if (/leetcode\.com\/problems\/([^/?#]+)/i.test(trimmed)) {
        nextPlatform = 'leetcode';
        const match = trimmed.match(/leetcode\.com\/problems\/([^/?#]+)/i);
        if (match && match[1] && !formData.title.trim()) {
          // Format slug: e.g. "trapping-rain-water" -> "Trapping Rain Water"
          nextTitle = match[1]
            .split('-')
            .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
            .join(' ');
        }
      } else if (/geeksforgeeks\.org/i.test(trimmed)) {
        nextPlatform = 'gfg';
      } else if (/codechef\.com/i.test(trimmed)) {
        nextPlatform = 'codechef';
      } else if (/hackerrank\.com/i.test(trimmed)) {
        nextPlatform = 'hackerrank';
      }
    } catch (e) { }

    setFormData((prev) => ({
      ...prev,
      link: url,
      platform: nextPlatform,
      title: nextTitle,
    }));
  };

  // Auto-fetch real problem metadata from backend
  const handleFetchMetadata = async (urlToFetch) => {
    const target = (urlToFetch || formData.link || '').trim();
    if (!target || !/^https?:\/\/.+/i.test(target)) {
      setFieldErrors((prev) => ({
        ...prev,
        link: 'Please enter a valid problem URL starting with http:// or https://',
      }));
      return;
    }

    const fetchSeq = ++metaFetchSeqRef.current;
    setFetchingMeta(true);
    setMetaSuccessMsg(null);
    setMetaErrorMsg(null);

    try {
      const res = await problemsApi.fetchMetadata(target);
      if (!isOpenRef.current || fetchSeq !== metaFetchSeqRef.current) return;
      const data = res?.data?.data || res?.data;
      if (data) {
        setFormData((prev) => ({
          ...prev,
          title: data.title || prev.title,
          platform: data.platform || prev.platform,
          difficulty: data.difficulty || prev.difficulty,
          topics: Array.isArray(data.topics) && data.topics.length > 0
            ? data.topics.join(', ')
            : prev.topics,
          link: data.link || target,
        }));

        setFieldErrors((prev) => {
          const updated = { ...prev };
          delete updated.title;
          delete updated.link;
          delete updated.topics;
          return updated;
        });

        const platformName = PLATFORM_NAMES[data.platform] || data.platform || 'Platform';
        setMetaSuccessMsg(`Auto-filled real details from ${platformName}!`);
        if (metaTimerRef.current) clearTimeout(metaTimerRef.current);
        metaTimerRef.current = setTimeout(() => setMetaSuccessMsg(null), 5000);
      }
    } catch (err) {
      if (!isOpenRef.current || fetchSeq !== metaFetchSeqRef.current) return;
      const msg = err.response?.data?.message || err.message || 'Could not fetch problem details.';
      setMetaErrorMsg(`Could not auto-fetch: ${msg} You can still enter details manually below.`);
      if (metaTimerRef.current) clearTimeout(metaTimerRef.current);
      metaTimerRef.current = setTimeout(() => setMetaErrorMsg(null), 7000);
    } finally {
      if (fetchSeq === metaFetchSeqRef.current) {
        setFetchingMeta(false);
      }
    }
  };

  const handleUrlPaste = (e) => {
    const pastedText = e.clipboardData?.getData('text');
    if (pastedText && /^https?:\/\/.+/i.test(pastedText.trim())) {
      e.preventDefault();
      const cleanUrl = pastedText.trim();
      handleUrlChange(cleanUrl);
      handleFetchMetadata(cleanUrl);
    }
  };

  // Toggle suggested topic in comma-separated list
  const toggleTopic = (topicName) => {
    if (fieldErrors.topics) {
      setFieldErrors((prev) => ({ ...prev, topics: undefined }));
    }
    const current = formData.topics
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const exists = current.some((t) => t.toLowerCase() === topicName.toLowerCase());
    let next;
    if (exists) {
      next = current.filter((t) => t.toLowerCase() !== topicName.toLowerCase());
    } else {
      next = [...current, topicName];
    }
    setFormData((prev) => ({ ...prev, topics: next.join(', ') }));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/75 backdrop-blur-[2px] animate-fade-in"
      data-lenis-prevent="true"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-lg max-h-[94dvh] sm:max-h-[90vh] flex flex-col bg-surface border border-line rounded-xl sm:rounded-2xl shadow-elevated overflow-hidden focus:outline-none"
        role="dialog"
        aria-modal="true"
        aria-labelledby="problem-modal-title"
        data-lenis-prevent="true"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 sm:py-4 border-b border-line bg-surface shrink-0">
          <div>
            <h2 id="problem-modal-title" className="text-sm font-semibold text-text">
              {initialData ? 'Edit Problem' : title}
            </h2>
            <p className="text-xs text-muted mt-0.5">
              {initialData
                ? 'Update problem identity, classification, and external link.'
                : 'Track a new DSA problem in your practice workspace.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="p-1.5 text-muted hover:text-text rounded-md hover:bg-surface-hover transition-all duration-150 active:scale-95 disabled:opacity-50 focus-visible:ring-1 focus-visible:ring-accent"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body + Pinned Footer */}
        <form onSubmit={handleSubmit} noValidate data-lenis-prevent="true" className="flex-1 min-h-0 flex flex-col">
          <div className="p-4 sm:p-5 space-y-4 overflow-y-auto overscroll-contain touch-pan-y flex-1 min-h-0">
          <FormAlert message={error} />

          {/* Reference Link (First for smart auto-fill when adding) */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-1 mb-1.5">
              <label className="block text-xs font-medium text-text-secondary">
                Problem URL <span className="text-danger">*</span>
              </label>
              {!initialData && (
                <span className="text-[10px] font-mono text-accent flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-accent animate-pulse shrink-0" />
                  <span>
                    Auto-fills<span className="hidden sm:inline"> real data</span> from URL
                  </span>
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <div className="relative flex-1 min-w-0">
                <input
                  id="problem-url-input"
                  name="url"
                  type="url"
                  value={formData.link}
                  onChange={(e) => handleUrlChange(e.target.value)}
                  onPaste={handleUrlPaste}
                  placeholder="https://leetcode.com/problems/merge-intervals/"
                  className={`w-full h-9 pl-8 pr-3 bg-surface-2 text-text text-xs rounded-md border transition-all duration-150 font-mono placeholder:text-muted/60 ${
                    fieldErrors.link
                      ? 'border-rose-500 shadow-[0_0_12px_rgba(244,63,94,0.35)] animate-shake'
                      : 'border-line focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent'
                  }`}
                />
                <LinkIcon className="w-3.5 h-3.5 text-muted absolute left-2.5 top-2.5 pointer-events-none" />
              </div>
              <button
                type="button"
                onClick={() => handleFetchMetadata(formData.link)}
                disabled={fetchingMeta || !formData.link.trim()}
                className="h-9 px-2.5 sm:px-3 shrink-0 inline-flex items-center gap-1.5 rounded-md text-xs font-medium bg-accent/15 hover:bg-accent/25 text-accent border border-accent/35 transition-all duration-150 active:scale-95 disabled:opacity-55 disabled:cursor-not-allowed"
                title="Auto-fetch problem title, difficulty, topics and platform"
              >
                {fetchingMeta ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span className="hidden sm:inline">Fetching...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>
                      Fetch<span className="hidden sm:inline"> Details</span>
                    </span>
                  </>
                )}
              </button>
            </div>
            {metaSuccessMsg && (
              <p className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400 mt-1.5 flex items-center gap-1 animate-fade-in">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>{metaSuccessMsg}</span>
              </p>
            )}
            {metaErrorMsg && (
              <p className="text-[11px] font-mono text-amber-700 dark:text-amber-400/90 mt-1.5 flex items-center gap-1 animate-fade-in">
                <span>{metaErrorMsg}</span>
              </p>
            )}
            {fieldErrors.link && (
              <p className="text-[11px] font-mono text-rose-600 dark:text-rose-400 mt-1 flex items-center gap-1">
                <span>⚠</span> {fieldErrors.link}
              </p>
            )}
          </div>

          {/* Problem Identity */}
          <div className={`space-y-3.5 transition-opacity duration-200 ${fetchingMeta ? 'opacity-60 pointer-events-none' : ''}`}>
            <div>
              <label htmlFor="problem-title-input" className="block text-xs font-medium text-text-secondary mb-1.5">
                Problem Title <span className="text-danger">*</span>
              </label>
              <input
                id="problem-title-input"
                name="title"
                type="text"
                value={formData.title}
                onChange={(e) => {
                  if (fieldErrors.title) {
                    setFieldErrors((prev) => ({ ...prev, title: undefined }));
                  }
                  setFormData({ ...formData, title: e.target.value });
                }}
                placeholder="e.g. Merge Intervals"
                className={`w-full h-9 px-3 bg-surface-2 text-text text-xs rounded-md border transition-all duration-150 placeholder:text-muted/60 ${
                  fieldErrors.title
                    ? 'border-rose-500 shadow-[0_0_12px_rgba(244,63,94,0.35)] animate-shake'
                    : 'border-line focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent'
                }`}
              />
              {fieldErrors.title && (
                <p className="text-[11px] font-mono text-rose-600 dark:text-rose-400 mt-1 flex items-center gap-1">
                  <span>⚠</span> {fieldErrors.title}
                </p>
              )}
            </div>

            {/* Platform & Difficulty Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1.5">
                  Platform <span className="text-danger">*</span>
                </label>
                <select
                  value={formData.platform}
                  onChange={(e) => setFormData({ ...formData, platform: e.target.value })}
                  className="w-full h-9 px-3 bg-surface-2 text-text text-xs rounded-md border border-line focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent transition-colors"
                >
                  {PLATFORMS.map((p) => (
                    <option key={p} value={p}>
                      {PLATFORM_NAMES[p] || p}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1.5">
                  Difficulty <span className="text-danger">*</span>
                </label>
                <select
                  value={formData.difficulty}
                  onChange={(e) => setFormData({ ...formData, difficulty: e.target.value })}
                  className="w-full h-9 px-3 bg-surface-2 text-text text-xs rounded-md border border-line focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent transition-colors"
                >
                  {DIFFICULTIES.map((d) => (
                    <option key={d} value={d}>
                      {d.charAt(0).toUpperCase() + d.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Section 3: Topics Classification */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-medium text-text-secondary">
                Topics (comma-separated) <span className="text-danger">*</span>
              </label>
              <span className="text-[10px] text-muted">Click chips to toggle</span>
            </div>
            <input
              type="text"
              value={formData.topics}
              onChange={(e) => {
                if (fieldErrors.topics) {
                  setFieldErrors((prev) => ({ ...prev, topics: undefined }));
                }
                setFormData({ ...formData, topics: e.target.value });
              }}
              placeholder="Array, Sorting, Two Pointers"
              className={`w-full h-9 px-3 bg-surface-2 text-text text-xs rounded-md border transition-all duration-150 placeholder:text-muted/60 ${
                fieldErrors.topics
                  ? 'border-rose-500 shadow-[0_0_12px_rgba(244,63,94,0.35)] animate-shake'
                  : 'border-line focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent'
              }`}
            />
            {fieldErrors.topics && (
              <p className="text-[11px] font-mono text-rose-600 dark:text-rose-400 mt-1 flex items-center gap-1">
                <span>⚠</span> {fieldErrors.topics}
              </p>
            )}

            {/* Quick Suggested Topics Pills */}
            <div className="flex flex-wrap gap-1.5 mt-2.5">
              {SUGGESTED_TOPICS.map((topicName) => {
                const isSelected = parsedTopicList.some(
                  (t) => t.toLowerCase() === topicName.toLowerCase()
                );
                return (
                  <button
                    key={topicName}
                    type="button"
                    onClick={() => toggleTopic(topicName)}
                    className={`px-2 py-0.5 rounded text-[10px] font-mono transition-all duration-150 active:scale-95 ${isSelected
                        ? 'bg-accent text-white font-medium shadow-xs'
                        : 'bg-surface-2 text-text-secondary hover:text-text hover:bg-surface-hover border border-line'
                      }`}
                  >
                    {isSelected ? `✓ ${topicName}` : `+ ${topicName}`}
                  </button>
                );
              })}
            </div>
          </div>
          </div>

          {/* Pinned Action Footer */}
          <div className="flex items-center justify-end gap-2.5 px-4 sm:px-5 py-3.5 border-t border-line bg-surface shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="h-9 px-3.5 text-xs font-medium text-text-secondary hover:text-text bg-surface-2 hover:bg-surface-hover border border-line rounded-md transition-all duration-150 active:scale-95 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="h-9 inline-flex items-center justify-center gap-1.5 px-4 text-xs font-medium bg-accent hover:bg-accent-hover active:scale-[0.99] text-white rounded-md transition-all duration-150 shadow-xs disabled:opacity-60"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{initialData ? 'Save Changes' : 'Create Problem'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
