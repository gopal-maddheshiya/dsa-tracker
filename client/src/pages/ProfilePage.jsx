import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { toSafeExternalUrl } from '../utils/safeUrl';
import {
  Mail,
  Calendar,
  Clock,
  Code2,
  ExternalLink,
  Edit3,
  CheckCircle2,
  AlertCircle,
  Save,
  Loader2,
  Award,
  Flame,
  Target,
  Settings as SettingsIcon,
  Plus,
  X,
  Share2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getSummary, getAdvanced } from '../api/analytics.api.js';
import { animateStaggerReveal } from '../lib/motion.js';
import ShareProgressModal from '../components/common/ShareProgressModal.jsx';

function sanitizePlatformHandle(raw, domainPattern) {
  if (!raw || typeof raw !== 'string') return '';
  let val = raw.trim();
  if (domainPattern) {
    const urlMatch = val.match(domainPattern);
    if (urlMatch && urlMatch[1]) {
      val = urlMatch[1];
    }
  }
  return val.replace(/^@+/, '').replace(/^\/+|\/+$/g, '').trim();
}

export default function ProfilePage() {
  const { user, updateProfile } = useAuth();

  // Profile Form States
  const [isEditing, setIsEditing] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [targetRole, setTargetRole] = useState(user?.targetRole ?? '');
  const [preferredLanguage, setPreferredLanguage] = useState(user?.preferredLanguage || 'C++');
  const [bio, setBio] = useState(user?.bio || '');
  const [leetcodeHandle, setLeetcodeHandle] = useState(user?.leetcodeHandle || '');
  const [codeforcesHandle, setCodeforcesHandle] = useState(user?.codeforcesHandle || '');
  const [githubHandle, setGithubHandle] = useState(user?.githubHandle || '');

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });
  const feedbackTimerRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    return animateStaggerReveal(profileRef.current, '[data-gsap-profile-section]', {
      y: 12,
      duration: 0.3,
      stagger: 0.045,
    });
  }, []);

  // Practice telemetry snapshot
  const [stats, setStats] = useState({
    solvedProblemsCount: 0,
    totalAttempted: 0,
    totalProblems: 0,
    currentStreak: 0,
    totalHours: '0.0',
    loading: true,
    error: '',
  });

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    async function loadStats() {
      try {
        const [sumRes, advRes] = await Promise.allSettled([
          getSummary(),
          getAdvanced({ scope: 'all' }),
        ]);

        if (isMounted) {
          const sum = sumRes.status === 'fulfilled' ? sumRes.value.data : null;
          const adv = advRes.status === 'fulfilled' ? advRes.value.data : null;
          const bothFailed = sumRes.status === 'rejected' && advRes.status === 'rejected';

          setStats({
            solvedProblemsCount: sum?.solvedProblemsCount ?? sum?.totalSolved ?? 0,
            totalAttempted: sum?.totalAttempted || 0,
            totalProblems: sum?.totalProblems || 0,
            currentStreak: adv?.rhythmMetrics?.currentStreak || 0,
            totalHours: adv?.timeStats?.totalHours || '0.0',
            loading: false,
            error: bothFailed ? 'Unable to load practice telemetry right now.' : '',
          });
        }
      } catch {
        if (isMounted) {
          setStats((s) => ({
            ...s,
            loading: false,
            error: 'Unable to load practice telemetry right now.',
          }));
        }
      }
    }
    loadStats();
    return () => {
      isMounted = false;
    };
  }, []);

  const resetFormFromUser = useCallback(() => {
    if (!user) return;
    setName(user.name || '');
    setTargetRole(user.targetRole ?? '');
    setPreferredLanguage(user.preferredLanguage || 'C++');
    setBio(user.bio || '');
    setLeetcodeHandle(user.leetcodeHandle || '');
    setCodeforcesHandle(user.codeforcesHandle || '');
    setGithubHandle(user.githubHandle || '');
  }, [user]);

  useEffect(() => {
    resetFormFromUser();
  }, [resetFormFromUser]);

  const handleToggleEdit = () => {
    if (isEditing) {
      resetFormFromUser();
      setIsEditing(false);
    } else {
      resetFormFromUser();
      setFeedback({ type: '', message: '' });
      setIsEditing(true);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', message: '' });

    if (!name.trim()) {
      setFeedback({ type: 'error', message: 'Display name cannot be empty.' });
      return;
    }

    const cleanLc = sanitizePlatformHandle(leetcodeHandle, /leetcode\.com\/(?:u\/)?([^/?#]+)/i);
    const cleanCf = sanitizePlatformHandle(codeforcesHandle, /codeforces\.com\/profile\/([^/?#]+)/i);
    const cleanGh = sanitizePlatformHandle(githubHandle, /github\.com\/([^/?#]+)/i);

    setSaving(true);
    try {
      await updateProfile({
        name: name.trim(),
        targetRole: targetRole.trim(),
        preferredLanguage: preferredLanguage.trim(),
        bio: bio.trim(),
        leetcodeHandle: cleanLc,
        codeforcesHandle: cleanCf,
        githubHandle: cleanGh,
      });

      setFeedback({ type: 'success', message: 'Profile updated successfully!' });
      setIsEditing(false);
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = setTimeout(() => setFeedback({ type: '', message: '' }), 4000);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err?.response?.data?.message || err?.message || 'Failed to update profile.',
      });
    } finally {
      setSaving(false);
    }
  };

  const displayInitial = (user?.name || 'D').charAt(0).toUpperCase();

  const formattedJoinedDate = (() => {
    if (!user?.createdAt) return 'Active Member';
    try {
      return new Date(user.createdAt).toLocaleDateString('en-US', {
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return 'Active Member';
    }
  })();

  const cleanLc = sanitizePlatformHandle(user?.leetcodeHandle, /leetcode\.com\/(?:u\/)?([^/?#]+)/i);
  const cleanCf = sanitizePlatformHandle(user?.codeforcesHandle, /codeforces\.com\/profile\/([^/?#]+)/i);
  const cleanGh = sanitizePlatformHandle(user?.githubHandle, /github\.com\/([^/?#]+)/i);

  const platformProfiles = [
    {
      id: 'leetcode',
      code: 'LC',
      name: 'LeetCode',
      handle: cleanLc,
      url: cleanLc ? `https://leetcode.com/u/${encodeURIComponent(cleanLc)}` : '',
      tone: 'text-amber-700 dark:text-amber-400 bg-amber-500/10 border-amber-500/20',
    },
    {
      id: 'codeforces',
      code: 'CF',
      name: 'Codeforces',
      handle: cleanCf,
      url: cleanCf ? `https://codeforces.com/profile/${encodeURIComponent(cleanCf)}` : '',
      tone: 'text-sky-700 dark:text-sky-400 bg-sky-500/10 border-sky-500/20',
    },
    {
      id: 'github',
      code: 'GH',
      name: 'GitHub',
      handle: cleanGh,
      url: cleanGh ? `https://github.com/${encodeURIComponent(cleanGh)}` : '',
      tone: 'text-text bg-surface-2 border-line',
    },
  ];

  return (
    <div ref={profileRef} className="space-y-6 max-w-4xl mx-auto pb-16">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-line pb-4">
        <div>
          <span className="text-[11px] font-mono font-semibold text-accent uppercase tracking-wider block mb-1">
            Account Identity
          </span>
          <h1 className="text-xl sm:text-2xl font-bold text-text tracking-tight">
            Profile
          </h1>
          <p className="text-xs sm:text-sm text-text-secondary mt-0.5">
            Your coding identity, practice milestones, and linked handles.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleToggleEdit}
            className={`h-9 inline-flex items-center gap-1.5 px-3.5 text-xs font-semibold rounded-xl transition-all active:scale-95 cursor-pointer ${
              isEditing
                ? 'bg-surface-2 hover:bg-surface-hover border border-line text-text'
                : 'bg-accent hover:bg-accent-hover text-white shadow-xs'
            }`}
          >
            {isEditing ? (
              <>
                <X className="w-3.5 h-3.5" />
                <span>Cancel</span>
              </>
            ) : (
              <>
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Profile</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setIsShareOpen(true)}
            disabled={stats.loading}
            className="h-9 inline-flex items-center gap-1.5 px-3.5 text-xs font-medium rounded-xl bg-surface-2 hover:bg-surface-hover border border-line text-text transition-all active:scale-95 cursor-pointer disabled:opacity-55"
            title="Export shareable progress card PNG"
          >
            <Share2 className="w-3.5 h-3.5 text-accent" />
            <span>Share Card</span>
          </button>

          <Link
            to="/settings"
            className="h-9 inline-flex items-center gap-1.5 px-3.5 text-xs font-medium rounded-xl bg-surface-2 hover:bg-surface-hover border border-line text-text transition-all active:scale-95"
          >
            <SettingsIcon className="w-3.5 h-3.5 text-muted" />
            <span>Settings</span>
          </Link>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback.message && (
        <div
          role="status"
          className={`p-3.5 rounded-xl border flex items-center gap-2.5 text-xs animate-fade-in ${
            feedback.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-400'
              : 'bg-rose-500/10 border-rose-500/25 text-rose-600 dark:text-rose-400'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {stats.error && (
        <div
          role="alert"
          className="p-3 rounded-xl border border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400 flex items-center gap-2.5 text-xs"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{stats.error}</span>
        </div>
      )}

      {/* 1. Clean Identity Card */}
      <div
        data-gsap-profile-section
        className="p-5 sm:p-6 rounded-2xl specular-card flex flex-col sm:flex-row sm:items-center gap-5"
      >
        <div className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-2xl bg-gradient-to-br from-accent to-accent-hover text-white font-bold flex items-center justify-center text-2xl sm:text-[28px] font-mono shadow-xs shrink-0 select-none">
          {displayInitial}
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg sm:text-xl font-bold text-text tracking-tight break-words">
              {user?.name}
            </h2>
            {user?.preferredLanguage && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-mono font-medium bg-surface-2 text-text-secondary border border-line">
                <Code2 className="w-3 h-3 text-accent shrink-0" />
                <span>{user.preferredLanguage}</span>
              </span>
            )}
          </div>

          {user?.bio && (
            <p className="text-xs sm:text-[13px] text-text-secondary leading-relaxed">
              {user.bio}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-0.5 text-xs text-muted">
            {user?.targetRole && (
              <span className="inline-flex items-center gap-1.5 text-text-secondary font-medium">
                <Target className="w-3.5 h-3.5 text-accent shrink-0" />
                <span>{user.targetRole}</span>
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 font-mono min-w-0">
              <Mail className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{user?.email}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono shrink-0">
              <Calendar className="w-3.5 h-3.5 shrink-0" />
              <span>Joined {formattedJoinedDate}</span>
            </span>
          </div>
        </div>
      </div>

      {/* 2. Collapsible Edit Form (shown smoothly when editing without hiding stats/handles) */}
      {isEditing && (
        <div className="p-5 sm:p-6 rounded-2xl specular-card border-t-2 border-t-accent/75 animate-fade-in">
          <div className="border-b border-line pb-3.5 mb-4">
            <h3 className="text-sm sm:text-base font-bold text-text">Edit Profile</h3>
            <p className="text-xs text-text-secondary mt-0.5">
              Update your name, role goal, primary language, and platform handles.
            </p>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="profile-name-input" className="block text-xs font-medium text-text-secondary mb-1.5">
                  Display Name *
                </label>
                <input
                  id="profile-name-input"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Aditya Verma"
                  required
                  className="w-full h-10 px-3.5 rounded-xl bg-surface-2 border border-line text-xs text-text placeholder-muted focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent transition-colors"
                />
              </div>

              <div>
                <label htmlFor="profile-role-input" className="block text-xs font-medium text-text-secondary mb-1.5">
                  Target Role / Goal
                </label>
                <input
                  id="profile-role-input"
                  type="text"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  placeholder="e.g. SDE-1 @ FAANG"
                  className="w-full h-10 px-3.5 rounded-xl bg-surface-2 border border-line text-xs text-text placeholder-muted focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent transition-colors"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="profile-lang-select" className="block text-xs font-medium text-text-secondary mb-1.5">
                  Primary Language
                </label>
                <select
                  id="profile-lang-select"
                  value={preferredLanguage}
                  onChange={(e) => setPreferredLanguage(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl bg-surface-2 border border-line text-xs text-text focus:outline-none focus:border-accent transition-colors"
                >
                  <option value="C++">C++</option>
                  <option value="Java">Java</option>
                  <option value="Python">Python</option>
                  <option value="JavaScript / TypeScript">JavaScript / TypeScript</option>
                  <option value="Go">Go</option>
                  <option value="Rust">Rust</option>
                  <option value="C#">C#</option>
                </select>
              </div>

              <div>
                <label htmlFor="profile-bio-input" className="block text-xs font-medium text-text-secondary mb-1.5">
                  Short Bio
                </label>
                <input
                  id="profile-bio-input"
                  type="text"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="e.g. Practicing DP and Graphs daily."
                  className="w-full h-10 px-3.5 rounded-xl bg-surface-2 border border-line text-xs text-text placeholder-muted focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent transition-colors"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-line/60">
              <span className="text-xs font-semibold text-text block mb-2.5">
                Coding Platform Handles
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label htmlFor="profile-lc-input" className="block text-[11px] font-mono text-muted mb-1">
                    LeetCode
                  </label>
                  <input
                    id="profile-lc-input"
                    type="text"
                    value={leetcodeHandle}
                    onChange={(e) => setLeetcodeHandle(e.target.value)}
                    placeholder="username or URL"
                    className="w-full h-9 px-3 rounded-lg bg-surface-2 border border-line text-xs text-text placeholder-muted focus:outline-none focus:border-accent transition-colors"
                  />
                </div>

                <div>
                  <label htmlFor="profile-cf-input" className="block text-[11px] font-mono text-muted mb-1">
                    Codeforces
                  </label>
                  <input
                    id="profile-cf-input"
                    type="text"
                    value={codeforcesHandle}
                    onChange={(e) => setCodeforcesHandle(e.target.value)}
                    placeholder="handle or URL"
                    className="w-full h-9 px-3 rounded-lg bg-surface-2 border border-line text-xs text-text placeholder-muted focus:outline-none focus:border-accent transition-colors"
                  />
                </div>

                <div>
                  <label htmlFor="profile-gh-input" className="block text-[11px] font-mono text-muted mb-1">
                    GitHub
                  </label>
                  <input
                    id="profile-gh-input"
                    type="text"
                    value={githubHandle}
                    onChange={(e) => setGithubHandle(e.target.value)}
                    placeholder="username or URL"
                    className="w-full h-9 px-3 rounded-lg bg-surface-2 border border-line text-xs text-text placeholder-muted focus:outline-none focus:border-accent transition-colors"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleToggleEdit}
                className="px-4 py-2 rounded-xl text-xs font-medium text-text-secondary hover:text-text bg-surface-2 hover:bg-surface-hover border border-line transition-colors cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 inline-flex items-center gap-2 rounded-xl text-xs font-semibold text-white bg-accent hover:bg-accent-hover transition-all active:scale-95 disabled:opacity-55 shadow-xs cursor-pointer"
              >
                {saving ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                <span>Save Changes</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 3. Unified 4-Stat Hairline Strip */}
      <div
        data-gsap-profile-section
        className="rounded-2xl specular-card overflow-hidden grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-line/60"
      >
        <Link
          to="/problems?status=solved"
          className="p-4 sm:p-5 hover:bg-surface-2/50 transition-colors flex flex-col justify-between group border-r border-line/60 sm:border-r-0"
        >
          <span className="text-[11px] font-medium text-text-secondary flex items-center gap-1.5 group-hover:text-text transition-colors">
            <Award className="w-3.5 h-3.5 text-accent shrink-0" />
            <span>Solved Problems</span>
          </span>
          <div className="text-2xl font-mono font-bold text-text mt-2 tabular-nums">
            {stats.loading || stats.error ? '—' : stats.solvedProblemsCount}
          </div>
          <span className="text-[10.5px] text-muted font-mono mt-0.5">
            of {stats.loading || stats.error ? '—' : stats.totalProblems} tracked
          </span>
        </Link>

        <div className="p-4 sm:p-5 flex flex-col justify-between">
          <span className="text-[11px] font-medium text-text-secondary flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span>Current Streak</span>
          </span>
          <div className="text-2xl font-mono font-bold text-text mt-2 tabular-nums">
            {stats.loading || stats.error ? '—' : `${stats.currentStreak}d`}
          </div>
          <span className="text-[10.5px] text-muted font-mono mt-0.5">consecutive days</span>
        </div>

        <Link
          to="/analytics"
          className="p-4 sm:p-5 hover:bg-surface-2/50 transition-colors flex flex-col justify-between group border-r border-line/60 sm:border-r-0"
        >
          <span className="text-[11px] font-medium text-text-secondary flex items-center gap-1.5 group-hover:text-text transition-colors">
            <Target className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <span>Practice Logs</span>
          </span>
          <div className="text-2xl font-mono font-bold text-text mt-2 tabular-nums">
            {stats.loading || stats.error ? '—' : stats.totalAttempted}
          </div>
          <span className="text-[10.5px] text-muted font-mono mt-0.5">recorded attempts</span>
        </Link>

        <Link
          to="/analytics"
          className="p-4 sm:p-5 hover:bg-surface-2/50 transition-colors flex flex-col justify-between group"
        >
          <span className="text-[11px] font-medium text-text-secondary flex items-center gap-1.5 group-hover:text-text transition-colors">
            <Clock className="w-3.5 h-3.5 text-sky-500 shrink-0" />
            <span>Focus Time</span>
          </span>
          <div className="text-2xl font-mono font-bold text-text mt-2 tabular-nums">
            {stats.loading || stats.error ? '—' : `${stats.totalHours}h`}
          </div>
          <span className="text-[10.5px] text-muted font-mono mt-0.5">coding time logged</span>
        </Link>
      </div>

      {/* 4. Connected Coding Profiles Card */}
      <div data-gsap-profile-section className="rounded-2xl specular-card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-line/60 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-text">Connected Coding Profiles</h3>
            <p className="text-[11px] text-text-secondary">
              Quick links to your external practice & GitHub profiles.
            </p>
          </div>
          {!isEditing && (
            <button
              type="button"
              onClick={handleToggleEdit}
              className="text-[11px] font-mono font-medium text-accent hover:underline cursor-pointer shrink-0"
            >
              Manage
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-line/60">
          {platformProfiles.map((p) => (
            <div
              key={p.id}
              className="p-4 sm:px-5 flex items-center justify-between gap-3 hover:bg-surface-2/40 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center font-mono font-bold text-xs shrink-0 ${p.tone}`}
                >
                  {p.code}
                </div>
                <div className="min-w-0">
                  <span className="text-xs font-semibold text-text block">{p.name}</span>
                  <span className="text-[11px] font-mono text-text-secondary truncate block">
                    {p.handle ? `@${p.handle}` : 'Not linked'}
                  </span>
                </div>
              </div>

              {toSafeExternalUrl(p.url) ? (
                <a
                  href={toSafeExternalUrl(p.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 rounded-lg text-muted hover:text-text hover:bg-surface-2 border border-transparent hover:border-line transition-all shrink-0"
                  title={`View ${p.name} profile`}
                  aria-label={`View ${p.name} profile`}
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={handleToggleEdit}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-mono text-accent hover:bg-accent/10 transition-colors cursor-pointer shrink-0"
                  title={`Link ${p.name} handle`}
                >
                  <Plus className="w-3 h-3" />
                  <span>Add</span>
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <ShareProgressModal
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        cardStats={{
          name: user?.name || 'Developer',
          targetRole: user?.targetRole || '',
          preferredLanguage: user?.preferredLanguage || '',
          handles: platformProfiles.filter((p) => p.handle),
          solvedCount: stats.solvedProblemsCount,
          totalProblems: stats.totalProblems,
          totalAttempted: stats.totalAttempted,
          streak: stats.currentStreak,
          totalHours: stats.totalHours,
        }}
      />
    </div>
  );
}
