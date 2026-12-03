import React, { useState, useEffect, useRef } from 'react';
import {
  Settings as SettingsIcon,
  Moon,
  Sun,
  Brain,
  Shield,
  KeyRound,
  Download,
  FileSpreadsheet,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Save,
  Loader2,
  Sparkles,
  Database,
  Smartphone,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNotifications } from '../context/NotificationContext';
import problemsApi from '../api/problems.api';
import { animateStaggerReveal } from '../lib/motion.js';

export default function SettingsPage() {
  const { user, updateProfile, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { devicePermission, requestDevicePermission, sendTestDeviceNotification } = useNotifications();

  // Algorithm / Practice Goal States
  const [dailyGoal, setDailyGoal] = useState(user?.dailyGoal || 2);
  const [reviewPreset, setReviewPreset] = useState(user?.reviewPreset || 'balanced');
  const [algoSaving, setAlgoSaving] = useState(false);
  const [algoFeedback, setAlgoFeedback] = useState({ type: '', message: '' });

  // Security / Password State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState({ type: '', message: '' });

  // Export States
  const [isExportingJson, setIsExportingJson] = useState(false);
  const [isExportingCsv, setIsExportingCsv] = useState(false);
  const [exportFeedback, setExportFeedback] = useState({ type: '', message: '' });

  const algoTimerRef = useRef(null);
  const passwordTimerRef = useRef(null);
  const exportTimerRef = useRef(null);
  const settingsRef = useRef(null);

  useEffect(() => {
    return animateStaggerReveal(settingsRef.current, '[data-gsap-section]', {
      y: 12,
      duration: 0.3,
      stagger: 0.045,
    });
  }, []);

  useEffect(() => {
    return () => {
      if (algoTimerRef.current) clearTimeout(algoTimerRef.current);
      if (passwordTimerRef.current) clearTimeout(passwordTimerRef.current);
      if (exportTimerRef.current) clearTimeout(exportTimerRef.current);
    };
  }, []);

  const hasExistingPassword = user?.hasPassword !== false;

  // Sync state if user changes
  useEffect(() => {
    if (user) {
      if (user.dailyGoal) setDailyGoal(user.dailyGoal);
      if (user.reviewPreset) setReviewPreset(user.reviewPreset);
    }
  }, [user]);

  // Handle saving Algorithm & Goal settings
  const handleSaveAlgoSettings = async (e) => {
    e.preventDefault();
    setAlgoFeedback({ type: '', message: '' });
    setAlgoSaving(true);

    try {
      await updateProfile({
        dailyGoal: Number(dailyGoal),
        reviewPreset,
      });
      setAlgoFeedback({ type: 'success', message: 'Preferences updated successfully!' });
      if (algoTimerRef.current) clearTimeout(algoTimerRef.current);
      algoTimerRef.current = setTimeout(() => setAlgoFeedback({ type: '', message: '' }), 4000);
    } catch (err) {
      setAlgoFeedback({
        type: 'error',
        message: err?.response?.data?.message || err?.message || 'Failed to save preferences.',
      });
    } finally {
      setAlgoSaving(false);
    }
  };

  // Handle password change or initial password setup (Google OAuth accounts)
  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordFeedback({ type: '', message: '' });

    if (hasExistingPassword && !currentPassword) {
      setPasswordFeedback({ type: 'error', message: 'Please enter your current password.' });
      return;
    }

    if (!newPassword || newPassword.length < 6) {
      setPasswordFeedback({ type: 'error', message: 'New password must be at least 6 characters long.' });
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordFeedback({ type: 'error', message: 'New passwords do not match.' });
      return;
    }

    setPasswordSaving(true);
    try {
      const payload = { newPassword };
      if (hasExistingPassword) {
        payload.currentPassword = currentPassword;
      }
      await updateProfile(payload);
      setPasswordFeedback({
        type: 'success',
        message: hasExistingPassword
          ? 'Password updated successfully!'
          : 'Account password created successfully!',
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      if (passwordTimerRef.current) clearTimeout(passwordTimerRef.current);
      passwordTimerRef.current = setTimeout(() => setPasswordFeedback({ type: '', message: '' }), 4000);
    } catch (err) {
      setPasswordFeedback({
        type: 'error',
        message: err?.response?.data?.message || err?.message || 'Failed to update password.',
      });
    } finally {
      setPasswordSaving(false);
    }
  };

  // Export JSON backup
  const handleExportJson = async () => {
    setIsExportingJson(true);
    setExportFeedback({ type: '', message: '' });
    try {
      const res = await problemsApi.getProblems();
      const exportPayload = {
        exportedAt: new Date().toISOString(),
        version: '2.0',
        user: { name: user?.name, email: user?.email },
        settings: { dailyGoal, reviewPreset, theme },
        problems: res.data?.problems || [],
      };
      const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
        type: 'application/json;charset=utf-8;',
      });
      const url = URL.createObjectURL(blob);
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute('href', url);
      downloadAnchor.setAttribute(
        'download',
        `dsa-tracker-backup-${new Date().toISOString().slice(0, 10)}.json`
      );
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setExportFeedback({ type: 'success', message: 'JSON backup downloaded successfully!' });
      if (exportTimerRef.current) clearTimeout(exportTimerRef.current);
      exportTimerRef.current = setTimeout(() => setExportFeedback({ type: '', message: '' }), 4000);
    } catch {
      setExportFeedback({ type: 'error', message: 'Failed to export JSON backup.' });
    } finally {
      setIsExportingJson(false);
    }
  };

  // Export CSV problem log
  const handleExportCsv = async () => {
    setIsExportingCsv(true);
    setExportFeedback({ type: '', message: '' });
    try {
      const res = await problemsApi.getProblems();
      const problems = res.data?.problems || [];
      if (problems.length === 0) {
        setExportFeedback({ type: 'error', message: 'No problem records found to export.' });
        setIsExportingCsv(false);
        return;
      }

      const headers = [
        'Title',
        'Difficulty',
        'Topics',
        'Status',
        'Platform',
        'Latest Time (Mins)',
        'Attempts Count',
        'Last Attempted At',
        'Latest Notes',
        'URL',
      ];

      const csvRows = [
        headers.join(','),
        ...problems.map((p) => {
          const escape = (str) => `"${(str ?? '').toString().replace(/"/g, '""')}"`;
          const topicsStr = Array.isArray(p.topics) ? p.topics.join('; ') : '';
          const latestStatus = p.latestAttempt?.status || 'not_attempted';
          const latestTime =
            p.latestAttempt?.timeTakenMinutes !== null &&
            p.latestAttempt?.timeTakenMinutes !== undefined
              ? p.latestAttempt.timeTakenMinutes
              : '';
          const lastAttemptedStr = p.latestAttempt?.attemptedAt
            ? new Date(p.latestAttempt.attemptedAt).toLocaleDateString()
            : '';
          const latestNotes = p.latestAttempt?.notes
            ? p.latestAttempt.notes.replace(/\r?\n/g, ' ')
            : '';

          return [
            escape(p.title),
            escape(p.difficulty),
            escape(topicsStr),
            escape(latestStatus),
            escape(p.platform),
            latestTime,
            p.attemptCount || 0,
            escape(lastAttemptedStr),
            escape(latestNotes),
            escape(p.link),
          ].join(',');
        }),
      ];

      const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute(
        'download',
        `dsa-problems-${new Date().toISOString().slice(0, 10)}.csv`
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setExportFeedback({ type: 'success', message: 'CSV log exported successfully!' });
      if (exportTimerRef.current) clearTimeout(exportTimerRef.current);
      exportTimerRef.current = setTimeout(() => setExportFeedback({ type: '', message: '' }), 4000);
    } catch {
      setExportFeedback({ type: 'error', message: 'Failed to export CSV file.' });
    } finally {
      setIsExportingCsv(false);
    }
  };

  return (
    <div ref={settingsRef} className="space-y-8 max-w-4xl mx-auto pb-16">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2.5 text-xs font-semibold text-accent uppercase tracking-wider mb-1.5">
          <SettingsIcon className="w-4 h-4" />
          <span>System & Workspace</span>
        </div>
        <h1 className="text-xl sm:text-2xl font-bold text-text tracking-tight">
          Application Settings
        </h1>
        <p className="text-xs sm:text-sm text-text-secondary mt-1">
          Configure appearance, spaced repetition algorithm parameters, security credentials, and data exports.
        </p>
      </div>

      {/* SECTION 1: APPEARANCE & THEME */}
      <section data-gsap-section className="bg-surface border border-line rounded-2xl p-5 sm:p-6 shadow-xs">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-9 h-9 rounded-xl bg-accent/10 border border-accent/20 flex items-center justify-center text-accent">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-bold text-text">Appearance & Theme</h2>
            <p className="text-xs text-text-secondary">
              Choose your visual aesthetic. Both modes feature curated contrast tokens.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Dark Mode Card */}
          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`flex items-start gap-4 p-4 rounded-xl border text-left transition-all ${theme === 'dark'
                ? 'border-accent bg-accent/5 ring-1 ring-accent/30'
                : 'border-line bg-surface-2 hover:border-accent/40 hover:bg-surface-hover'
              }`}
          >
            <div className="w-10 h-10 rounded-lg bg-[#161618] border border-white/10 flex items-center justify-center text-amber-400 shrink-0">
              <Moon className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <span className="text-xs sm:text-sm font-bold text-text">Dark Obsidian</span>
                {theme === 'dark' && (
                  <span className="text-[10px] font-semibold text-accent px-2 py-0.5 rounded-full bg-accent/15 border border-accent/20">
                    Active
                  </span>
                )}
              </div>
              <p className="text-xs text-text-secondary mt-1">
                Deep black workspace with warm ember accents. Optimized for late-night grind.
              </p>
            </div>
          </button>

          {/* Light Mode Card */}
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`flex items-start gap-4 p-4 rounded-xl border text-left transition-all ${theme === 'light'
                ? 'border-accent bg-accent/5 ring-1 ring-accent/30'
                : 'border-line bg-surface-2 hover:border-accent/40 hover:bg-surface-hover'
              }`}
          >
            <div className="w-10 h-10 rounded-lg bg-[#ffffff] border border-black/10 flex items-center justify-center text-amber-500 shrink-0">
              <Sun className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <span className="text-xs sm:text-sm font-bold text-text">Light Studio</span>
                {theme === 'light' && (
                  <span className="text-[10px] font-semibold text-accent px-2 py-0.5 rounded-full bg-accent/15 border border-accent/20">
                    Active
                  </span>
                )}
              </div>
              <p className="text-xs text-text-secondary mt-1">
                Clean daylight slate aesthetic with crisp typography and subtle borders.
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* SECTION 2: SPACED REPETITION & PRACTICE GOALS */}
      <section data-gsap-section className="bg-surface border border-line rounded-2xl p-5 sm:p-6 shadow-xs">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-9 h-9 rounded-xl bg-accent/10 border border-accent/20 flex items-center justify-center text-accent">
            <Brain className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-bold text-text">Revision Algorithm & Goals</h2>
            <p className="text-xs text-text-secondary">
              Tune your Leitner spaced repetition cadence and daily discipline targets.
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveAlgoSettings} className="space-y-6">
          {algoFeedback.message && (
            <div
              role="status"
              className={`p-3.5 rounded-xl border flex items-center gap-3 text-xs ${algoFeedback.type === 'success'
                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-700 dark:text-emerald-400'
                  : 'bg-rose-500/10 border-rose-500/20 text-rose-600 dark:text-rose-400'
                }`}
            >
              {algoFeedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{algoFeedback.message}</span>
            </div>
          )}

          {/* Daily Problem Target */}
          <div>
            <label className="block text-xs font-semibold text-text mb-2">
              Daily Target Problems
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {[1, 2, 3, 5, 10].map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => setDailyGoal(count)}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-semibold transition-all flex flex-col items-center gap-1 ${dailyGoal === count
                      ? 'border-accent bg-accent/10 text-accent ring-1 ring-accent/30 shadow-xs'
                      : 'border-line bg-surface-2 text-text-secondary hover:text-text hover:bg-surface-hover'
                    }`}
                >
                  <span className="text-base font-mono font-bold text-text">{count}</span>
                  <span className="text-[10px] text-muted">problems / day</span>
                </button>
              ))}
            </div>
          </div>

          {/* Spaced Repetition Preset */}
          <div>
            <label className="block text-xs font-semibold text-text mb-2">
              Spaced Repetition Preset
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                {
                  id: 'balanced',
                  title: 'Balanced Cadence',
                  desc: 'Standard intervals: Struggled 2d · Revisit 5d · Solved 14d. Ideal for steady long-term recall.',
                },
                {
                  id: 'aggressive',
                  title: 'Interview Sprint',
                  desc: 'Accelerated intervals: Struggled 1d · Revisit 3d · Solved 7d. High intensity for upcoming rounds.',
                },
                {
                  id: 'relaxed',
                  title: 'Relaxed Recall',
                  desc: 'Gentle intervals: Struggled 3d · Revisit 7d · Solved 21d. Low pressure for casual practice.',
                },
              ].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setReviewPreset(p.id)}
                  className={`p-3.5 rounded-xl border text-left transition-all ${reviewPreset === p.id
                      ? 'border-accent bg-accent/10 ring-1 ring-accent/30'
                      : 'border-line bg-surface-2 hover:bg-surface-hover'
                    }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span
                      className={`text-xs font-bold ${reviewPreset === p.id ? 'text-accent' : 'text-text'
                        }`}
                    >
                      {p.title}
                    </span>
                    {reviewPreset === p.id && (
                      <span className="w-2 h-2 rounded-full bg-accent" />
                    )}
                  </div>
                  <p className="text-[11px] text-text-secondary leading-relaxed">{p.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={algoSaving}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-accent text-white font-semibold text-xs hover:brightness-105 active:scale-95 transition-all disabled:opacity-50"
            >
              {algoSaving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Algorithm Settings</span>
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {/* SECTION: DEVICE & PHONE PUSH NOTIFICATIONS */}
      <section data-gsap-section className="bg-surface border border-line rounded-2xl p-5 sm:p-6 shadow-xs">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-9 h-9 rounded-xl bg-accent/10 border border-accent/20 flex items-center justify-center text-accent">
            <Smartphone className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-bold text-text">Device & Lock Screen Alerts</h2>
            <p className="text-xs text-text-secondary">
              Receive spaced repetition reminders and streak warnings directly on your phone or desktop.
            </p>
          </div>
        </div>

        <div className="p-4 sm:p-5 rounded-xl border border-line bg-surface-2/60 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs sm:text-sm font-bold text-text">
                  Browser & Mobile Push Notifications
                </span>
                {devicePermission === 'granted' ? (
                  <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/20">
                    Active
                  </span>
                ) : devicePermission === 'denied' ? (
                  <span className="text-[10px] font-semibold text-rose-600 dark:text-rose-400 px-2 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/20">
                    Blocked
                  </span>
                ) : devicePermission === 'unsupported' ? (
                  <span className="text-[10px] font-semibold text-muted px-2 py-0.5 rounded-full bg-surface-2 border border-line">
                    Unsupported
                  </span>
                ) : (
                  <span className="text-[10px] font-semibold text-muted px-2 py-0.5 rounded-full bg-surface-2 border border-line">
                    Inactive
                  </span>
                )}
              </div>
              <p className="text-xs text-text-secondary mt-1 max-w-xl leading-relaxed">
                When enabled, the service worker delivers system alerts when problems exceed their Leitner threshold or when your daily consistency target is pending.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {devicePermission === 'granted' ? (
                <button
                  type="button"
                  onClick={sendTestDeviceNotification}
                  className="px-3.5 py-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-semibold text-xs hover:bg-emerald-500/20 active:scale-95 transition-all shadow-xs"
                >
                  Send Test Notification
                </button>
              ) : devicePermission === 'default' ? (
                <button
                  type="button"
                  onClick={requestDevicePermission}
                  className="px-4 py-2 rounded-xl bg-accent text-white font-semibold text-xs hover:brightness-110 active:scale-95 transition-all shadow-xs"
                >
                  Enable Phone Alerts
                </button>
              ) : devicePermission === 'denied' ? (
                <span className="text-[11px] text-muted font-mono">
                  Unblock in browser URL bar settings
                </span>
              ) : (
                <span className="text-[11px] text-muted font-mono">
                  Not supported in this browser or context
                </span>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-line/60 grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px] text-muted">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-accent shrink-0" />
              <span>Overdue spaced review alerts</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-accent shrink-0" />
              <span>Daily momentum & streak protection</span>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: SECURITY & PASSWORD */}
      <section data-gsap-section className="bg-surface border border-line rounded-2xl p-5 sm:p-6 shadow-xs">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-9 h-9 rounded-xl bg-accent/10 border border-accent/20 flex items-center justify-center text-accent">
            <Shield className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-bold text-text">Security & Credentials</h2>
            <p className="text-xs text-text-secondary">
              Update account password with bcrypt validation.
            </p>
          </div>
        </div>

        <form onSubmit={handleChangePassword} className="space-y-4">
          {passwordFeedback.message && (
            <div
              role="status"
              className={`p-3.5 rounded-xl border flex items-center gap-3 text-xs ${passwordFeedback.type === 'success'
                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-700 dark:text-emerald-400'
                  : 'bg-rose-500/10 border-rose-500/20 text-rose-600 dark:text-rose-400'
                }`}
            >
              {passwordFeedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{passwordFeedback.message}</span>
            </div>
          )}

          {/* Current Password (omitted when Google account has no password set yet) */}
          {hasExistingPassword ? (
            <div>
              <label htmlFor="settings-current-password" className="block text-xs font-semibold text-text mb-1.5">
                Current Password
              </label>
              <div className="relative">
                <input
                  id="settings-current-password"
                  type={showCurrentPassword ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="w-full bg-surface-2 border border-line rounded-xl px-3.5 py-2.5 pr-10 text-xs text-text placeholder-muted focus:outline-none focus:border-accent transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  aria-label={showCurrentPassword ? 'Hide current password' : 'Show current password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-text"
                >
                  {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          ) : (
            <p className="text-xs text-text-secondary bg-surface-2/70 border border-line rounded-xl px-3.5 py-2.5">
              Signed in via Google OAuth. You can set an account password below for direct email sign-in.
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* New Password */}
            <div>
              <label htmlFor="settings-new-password" className="block text-xs font-semibold text-text mb-1.5">
                New Password
              </label>
              <div className="relative">
                <input
                  id="settings-new-password"
                  type={showNewPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="w-full bg-surface-2 border border-line rounded-xl px-3.5 py-2.5 pr-10 text-xs text-text placeholder-muted focus:outline-none focus:border-accent transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-text"
                >
                  {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label htmlFor="settings-confirm-password" className="block text-xs font-semibold text-text mb-1.5">
                Confirm New Password
              </label>
              <div className="relative">
                <input
                  id="settings-confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full bg-surface-2 border border-line rounded-xl px-3.5 py-2.5 pr-10 text-xs text-text placeholder-muted focus:outline-none focus:border-accent transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-text"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={passwordSaving || (hasExistingPassword && !currentPassword) || !newPassword}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-surface-2 border border-line text-text hover:border-accent hover:text-accent hover:bg-surface-hover font-semibold text-xs active:scale-95 transition-all shadow-xs disabled:opacity-55 disabled:cursor-not-allowed"
            >
              {passwordSaving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Updating...</span>
                </>
              ) : (
                <>
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>{hasExistingPassword ? 'Update Password' : 'Set Password'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {/* SECTION 4: DATA EXPORT & BACKUPS */}
      <section data-gsap-section className="bg-surface border border-line rounded-2xl p-5 sm:p-6 shadow-xs">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-9 h-9 rounded-xl bg-accent/10 border border-accent/20 flex items-center justify-center text-accent">
            <Database className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-bold text-text">Data Portability & Backups</h2>
            <p className="text-xs text-text-secondary">
              Export your problems, notes, and revision history anytime.
            </p>
          </div>
        </div>

        {exportFeedback.message && (
          <div
            role="status"
            className={`p-3.5 rounded-xl border flex items-center gap-3 text-xs mb-4 ${exportFeedback.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-700 dark:text-emerald-400'
                : 'bg-rose-500/10 border-rose-500/20 text-rose-600 dark:text-rose-400'
              }`}
          >
            {exportFeedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{exportFeedback.message}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* JSON Export */}
          <div className="p-4 rounded-xl border border-line bg-surface-2 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2.5 mb-1.5">
                <Download className="w-4 h-4 text-accent" />
                <span className="text-xs font-bold text-text">Full JSON Backup</span>
              </div>
              <p className="text-[11px] text-text-secondary leading-relaxed">
                Contains problem metadata, topic tags, links, latest attempt status & notes, and your workspace settings.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportJson}
              disabled={isExportingJson}
              className="mt-4 flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-surface border border-line hover:border-accent hover:text-accent text-xs font-semibold text-text transition-all active:scale-95 disabled:opacity-50"
            >
              {isExportingJson ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Preparing JSON...</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  <span>Download .JSON</span>
                </>
              )}
            </button>
          </div>

          {/* CSV Export */}
          <div className="p-4 rounded-xl border border-line bg-surface-2 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2.5 mb-1.5">
                <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span className="text-xs font-bold text-text">CSV Spreadsheet</span>
              </div>
              <p className="text-[11px] text-text-secondary leading-relaxed">
                Clean tabular format compatible with Microsoft Excel, Google Sheets, or Notion.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={isExportingCsv}
              className="mt-4 flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-surface border border-line hover:border-emerald-500 hover:text-emerald-700 dark:hover:text-emerald-400 text-xs font-semibold text-text transition-all active:scale-95 disabled:opacity-50"
            >
              {isExportingCsv ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Preparing CSV...</span>
                </>
              ) : (
                <>
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Download .CSV</span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 5: ACCOUNT SESSION / SIGN OUT */}
      <section data-gsap-section className="bg-surface border border-rose-500/20 rounded-2xl p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-text">Session Management</h2>
            <p className="text-xs text-text-secondary mt-0.5">
              Signed in as <span className="font-mono text-text">{user?.email}</span>. Clear tokens to end session.
            </p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 text-xs font-semibold transition-all active:scale-95 shrink-0"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out of Account</span>
          </button>
        </div>
      </section>
    </div>
  );
}
