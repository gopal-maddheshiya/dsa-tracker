import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useAuth } from './AuthContext';
import { analyticsApi } from '../api/analytics.api';
import { webPush } from '../lib/webPush';

const NotificationContext = createContext(null);

const STORAGE_KEY_PREFIX = 'dsa_notifications_state_';
const DEVICE_ALERT_DATE_PREFIX = 'dsa_last_device_alert_date_';

function getLocalDateString(date = new Date()) {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

/**
 * Computes deterministic relative time label
 */
function getRelativeTimeLabel(dateStr) {
  if (!dateStr) return 'Recently';
  const now = new Date();
  const past = new Date(dateStr);
  const diffMs = now - past;
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  return past.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/**
 * NotificationProvider: Manages real-time spaced repetition alerts, topic friction
 * warnings, and daily practice reminders.
 */
export function NotificationProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [devicePermission, setDevicePermission] = useState(() => webPush.getPermission());
  const fetchSeqRef = useRef(0);
  const notificationsRef = useRef([]);
  const lastFocusFetchRef = useRef(0);

  useEffect(() => {
    notificationsRef.current = notifications;
  }, [notifications]);

  // Storage & alert keys isolated per user
  const userKey = user?.id || user?._id || 'guest';
  const storageKey = useMemo(() => `${STORAGE_KEY_PREFIX}${userKey}`, [userKey]);
  const deviceAlertDateKey = useMemo(() => `${DEVICE_ALERT_DATE_PREFIX}${userKey}`, [userKey]);

  // Read saved state (read IDs, dismissed IDs) from localStorage
  const loadSavedState = useCallback(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          readIds: Array.isArray(parsed?.readIds) ? parsed.readIds : [],
          dismissedIds: Array.isArray(parsed?.dismissedIds) ? parsed.dismissedIds : [],
        };
      }
    } catch (err) {
      console.warn('Could not read notification state from storage:', err);
    }
    return { readIds: [], dismissedIds: [] };
  }, [storageKey]);

  // Persist bounded read/dismissed IDs so localStorage never grows unboundedly
  const saveState = useCallback((readIds, dismissedIds) => {
    try {
      const boundedReadIds = Array.isArray(readIds) ? readIds.slice(-200) : [];
      const boundedDismissedIds = Array.isArray(dismissedIds) ? dismissedIds.slice(-200) : [];
      localStorage.setItem(
        storageKey,
        JSON.stringify({ readIds: boundedReadIds, dismissedIds: boundedDismissedIds })
      );
    } catch (err) {
      console.warn('Could not save notification state to storage:', err);
    }
  }, [storageKey]);

  /**
   * Fetches data from revision-queue, topics, and heatmap to generate real notifications
   */
  const fetchAndGenerateNotifications = useCallback(async () => {
    const reqId = ++fetchSeqRef.current;

    if (!isAuthenticated) {
      setIsOpen(false);
      setNotifications([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const { readIds, dismissedIds } = loadSavedState();
      const readSet = new Set(readIds);
      const dismissedSet = new Set(dismissedIds);

      // Parallel query to analytics endpoints
      const [queueRes, topicsRes, heatmapRes] = await Promise.allSettled([
        analyticsApi.getRevisionQueue(),
        analyticsApi.getTopics(),
        analyticsApi.getHeatmap(),
      ]);

      if (reqId !== fetchSeqRef.current) return;

      const items = [];
      const todayStr = getLocalDateString();
      const allFailed =
        queueRes.status === 'rejected' &&
        topicsRes.status === 'rejected' &&
        heatmapRes.status === 'rejected';

      // 1. Spaced Repetition Due & Overdue Items (cycle-scoped IDs so future attempts re-notify)
      if (queueRes.status === 'fulfilled' && Array.isArray(queueRes.value?.data?.queue)) {
        const queue = queueRes.value.data.queue;

        queue.forEach((problem) => {
          const isOverdue = problem.daysSinceLastAttempt > problem.intervalDays;
          const isDue = problem.daysSinceLastAttempt >= problem.intervalDays;
          const cycleTag = problem.lastAttemptedAt
            ? String(problem.lastAttemptedAt).slice(0, 10)
            : 'init';

          if (isOverdue) {
            const notifId = `rev-overdue-${problem.id}-${cycleTag}`;
            if (!dismissedSet.has(notifId)) {
              const overdueDays = Math.max(
                0.1,
                Number((problem.daysSinceLastAttempt - problem.intervalDays).toFixed(1))
              );
              const priorityDisplay = Number(problem.priorityScore || 0).toFixed(1);
              items.push({
                id: notifId,
                category: 'revisions',
                urgency: 'high',
                title: `Overdue: ${problem.title}`,
                message: `Exceeded spaced interval by ${overdueDays} day(s). Priority score: ${priorityDisplay}.`,
                timestamp: problem.lastAttemptedAt,
                timeLabel: getRelativeTimeLabel(problem.lastAttemptedAt),
                badge: 'OVERDUE',
                actionLabel: 'Review Problem',
                actionUrl: `/problems/${problem.id}`,
                read: readSet.has(notifId),
              });
            }
          } else if (isDue) {
            const notifId = `rev-due-${problem.id}-${cycleTag}`;
            if (!dismissedSet.has(notifId)) {
              items.push({
                id: notifId,
                category: 'revisions',
                urgency: 'medium',
                title: `Revision Due: ${problem.title}`,
                message: `Leitner interval of ${problem.intervalDays} day(s) reached today. Refresh your recall before memory decay.`,
                timestamp: problem.lastAttemptedAt,
                timeLabel: getRelativeTimeLabel(problem.lastAttemptedAt),
                badge: 'DUE TODAY',
                actionLabel: 'Review Problem',
                actionUrl: `/problems/${problem.id}`,
                read: readSet.has(notifId),
              });
            }
          }
        });
      }

      // 2. High Topic Friction Alerts (Struggle Ratio >= 50% with at least 2 struggle attempts)
      if (topicsRes.status === 'fulfilled' && Array.isArray(topicsRes.value?.data?.topics)) {
        const topics = topicsRes.value.data.topics;
        const highestStruggleTopic = topics.find(
          (t) => t.struggleRatio >= 0.5 && t.struggledCount >= 2
        );

        if (highestStruggleTopic) {
          const notifId = `topic-friction-${highestStruggleTopic.topic.toLowerCase().replace(/\s+/g, '-')}-n${highestStruggleTopic.struggledCount}`;
          if (!dismissedSet.has(notifId)) {
            items.push({
              id: notifId,
              category: 'weakness',
              urgency: 'medium',
              title: `Topic Friction: ${highestStruggleTopic.topic}`,
              message: `${Math.round(highestStruggleTopic.struggleRatio * 100)}% struggle rate over ${highestStruggleTopic.totalAttempts} attempts. Consider practicing foundational patterns.`,
              timestamp: new Date().toISOString(),
              timeLabel: 'Active Alert',
              badge: 'WEAKNESS',
              actionLabel: `Practice ${highestStruggleTopic.topic}`,
              actionUrl: `/problems?search=${encodeURIComponent(highestStruggleTopic.topic)}`,
              read: readSet.has(notifId),
            });
          }
        }
      }

      // 3. Daily Practice Goal & Streak Status (honors user.dailyGoal)
      if (heatmapRes.status === 'fulfilled' && Array.isArray(heatmapRes.value?.data?.heatmap)) {
        const heatmap = heatmapRes.value.data.heatmap;
        const todayAttempt = heatmap.find((item) => item.date === todayStr);
        const todayCount = todayAttempt?.count || 0;
        const targetGoal = Math.max(1, Number(user?.dailyGoal) || 2);

        if (todayCount < targetGoal) {
          const remaining = targetGoal - todayCount;
          const notifId = `daily-goal-pending-${todayStr}`;
          if (!dismissedSet.has(notifId)) {
            items.push({
              id: notifId,
              category: 'daily',
              urgency: 'low',
              title: 'Daily Practice Goal',
              message:
                todayCount === 0
                  ? `No practice attempts logged today yet. Log ${targetGoal} ${targetGoal === 1 ? 'problem' : 'problems'} to hit your daily target!`
                  : `${todayCount}/${targetGoal} attempts logged today — ${remaining} more to complete your daily goal!`,
              timestamp: new Date().toISOString(),
              timeLabel: 'Today',
              badge: 'GOAL',
              actionLabel: 'Pick Problem',
              actionUrl: '/problems',
              read: readSet.has(notifId),
            });
          }
        } else {
          const notifId = `daily-goal-met-${todayStr}`;
          if (!dismissedSet.has(notifId)) {
            items.push({
              id: notifId,
              category: 'daily',
              urgency: 'low',
              title: 'Daily Goal Completed',
              message: `Great consistency! You've logged ${todayCount} attempt(s) today and hit your ${targetGoal}-problem goal.`,
              timestamp: new Date().toISOString(),
              timeLabel: 'Today',
              badge: 'STREAK',
              actionLabel: 'View Analytics',
              actionUrl: '/analytics',
              read: readSet.has(notifId),
            });
          }
        }
      }

      // 4. System Sync Status (warning if all endpoints failed, otherwise healthy welcome state)
      if (allFailed) {
        items.push({
          id: 'system-sync-error',
          category: 'system',
          urgency: 'medium',
          title: 'Could Not Refresh Telemetry',
          message: 'Unable to reach analytics server right now. Check your connection and try again.',
          timestamp: new Date().toISOString(),
          timeLabel: 'Offline',
          badge: 'SYNC ISSUE',
          actionLabel: 'Retry Sync',
          actionType: 'retry',
          actionUrl: null,
          read: false,
        });
      } else if (items.length === 0) {
        const notifId = 'system-engine-ready';
        if (!dismissedSet.has(notifId)) {
          items.push({
            id: notifId,
            category: 'system',
            urgency: 'low',
            title: 'Spaced Repetition Engine Active',
            message: 'Your revision queue automatically schedules reviews as you log problem attempts.',
            timestamp: new Date().toISOString(),
            timeLabel: 'Active',
            badge: 'SYSTEM',
            actionLabel: 'View Queue',
            actionUrl: '/revision',
            read: readSet.has(notifId),
          });
        }
      }

      // Sort: high urgency first, unread first
      items.sort((a, b) => {
        if (a.read !== b.read) return a.read ? 1 : -1;
        const urgencyOrder = { high: 0, medium: 1, low: 2 };
        return (urgencyOrder[a.urgency] ?? 2) - (urgencyOrder[b.urgency] ?? 2);
      });

      if (reqId !== fetchSeqRef.current) return;
      setNotifications(items);

      // Sync latest browser permission & auto-dispatch device push notification once per day for urgent reviews
      const currentPermission = webPush.getPermission();
      setDevicePermission(currentPermission);
      if (currentPermission === 'granted') {
        const overdueItems = items.filter((n) => n.badge === 'OVERDUE' && !n.read);
        const dueTodayItems = items.filter((n) => n.badge === 'DUE TODAY' && !n.read);
        const lastAlertDate = localStorage.getItem(deviceAlertDateKey);

        if (lastAlertDate !== todayStr && (overdueItems.length > 0 || dueTodayItems.length > 0)) {
          if (overdueItems.length > 0) {
            webPush.sendNotification({
              title: `DSA Tracker · ${overdueItems.length} Revision${overdueItems.length > 1 ? 's' : ''} Overdue`,
              body: `${overdueItems[0].title} is due for spaced review. Tap to refresh recall!`,
              url: '/revision',
              tag: 'dsa-overdue-alert',
            });
          } else {
            webPush.sendNotification({
              title: `DSA Tracker · ${dueTodayItems.length} Review${dueTodayItems.length > 1 ? 's' : ''} Due Today`,
              body: `${dueTodayItems[0].title} is ready for today's spaced repetition check.`,
              url: '/revision',
              tag: 'dsa-due-today-alert',
            });
          }
          localStorage.setItem(deviceAlertDateKey, todayStr);
        }
      }
    } catch (err) {
      console.warn('Failed to generate notifications:', err);
    } finally {
      lastFocusFetchRef.current = Date.now();
      if (reqId === fetchSeqRef.current) {
        setLoading(false);
      }
    }
  }, [isAuthenticated, user?.dailyGoal, user?.reviewPreset, loadSavedState, deviceAlertDateKey]);

  // Initial fetch, focus/visibility sync, permission watcher, and periodic background refresh
  useEffect(() => {
    fetchAndGenerateNotifications();

    const maybeRefresh = () => {
      setDevicePermission(webPush.getPermission());
      const now = Date.now();
      if (now - lastFocusFetchRef.current > 30000) {
        lastFocusFetchRef.current = now;
        fetchAndGenerateNotifications();
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        maybeRefresh();
      }
    };

    window.addEventListener('focus', maybeRefresh);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    let permStatus = null;
    const handlePermissionChange = () => {
      setDevicePermission(webPush.getPermission());
    };
    if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'notifications' })
        .then((status) => {
          permStatus = status;
          status.addEventListener?.('change', handlePermissionChange);
        })
        .catch(() => {
          // Permissions API query unsupported for notifications in some browsers
        });
    }

    const intervalId = isAuthenticated
      ? window.setInterval(() => {
          if (document.visibilityState === 'visible') {
            lastFocusFetchRef.current = Date.now();
            fetchAndGenerateNotifications();
          }
        }, 5 * 60 * 1000)
      : null;

    return () => {
      window.removeEventListener('focus', maybeRefresh);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (permStatus?.removeEventListener) {
        permStatus.removeEventListener('change', handlePermissionChange);
      }
      if (intervalId !== null) {
        window.clearInterval(intervalId);
      }
    };
  }, [fetchAndGenerateNotifications, isAuthenticated]);

  // Re-sync permission and refresh stale notifications whenever the popover opens
  useEffect(() => {
    if (!isOpen) return;
    setDevicePermission(webPush.getPermission());
    if (Date.now() - lastFocusFetchRef.current > 30000) {
      lastFocusFetchRef.current = Date.now();
      fetchAndGenerateNotifications();
    }
  }, [isOpen, fetchAndGenerateNotifications]);

  // Actions (keep localStorage side-effects outside functional state updaters)
  const markAsRead = useCallback((id) => {
    const { readIds, dismissedIds } = loadSavedState();
    const newReadIds = Array.from(new Set([...readIds, id]));
    saveState(newReadIds, dismissedIds);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, [loadSavedState, saveState]);

  const markAllAsRead = useCallback(() => {
    const { readIds, dismissedIds } = loadSavedState();
    const allIds = notificationsRef.current.map((n) => n.id);
    const mergedReadIds = Array.from(new Set([...readIds, ...allIds]));
    saveState(mergedReadIds, dismissedIds);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, [loadSavedState, saveState]);

  const dismiss = useCallback((id) => {
    const { readIds, dismissedIds } = loadSavedState();
    const newDismissedIds = Array.from(new Set([...dismissedIds, id]));
    saveState(readIds, newDismissedIds);
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, [loadSavedState, saveState]);

  const clearAll = useCallback(() => {
    const { readIds, dismissedIds } = loadSavedState();
    const allIds = notificationsRef.current.map((n) => n.id);
    const newDismissed = Array.from(new Set([...dismissedIds, ...allIds]));
    saveState(readIds, newDismissed);
    setNotifications([]);
  }, [loadSavedState, saveState]);

  const toggleOpen = useCallback(() => {
    setIsOpen((prev) => !prev);
  }, []);

  const close = useCallback(() => {
    setIsOpen(false);
  }, []);

  const requestDevicePermission = useCallback(async () => {
    const res = await webPush.requestPermission();
    setDevicePermission(res);
    if (res === 'granted') {
      await webPush.sendTestNotification();
    }
    return res;
  }, []);

  const sendTestDeviceNotification = useCallback(async () => {
    const res = await webPush.sendTestNotification();
    setDevicePermission(webPush.getPermission());
    return res;
  }, []);

  const unreadCount = useMemo(() => {
    return notifications.filter((n) => !n.read).length;
  }, [notifications]);

  const value = {
    notifications,
    unreadCount,
    loading,
    isOpen,
    setIsOpen,
    toggleOpen,
    close,
    markAsRead,
    markAllAsRead,
    dismiss,
    clearAll,
    refreshNotifications: fetchAndGenerateNotifications,
    devicePermission,
    requestDevicePermission,
    sendTestDeviceNotification,
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
}

export default NotificationContext;
