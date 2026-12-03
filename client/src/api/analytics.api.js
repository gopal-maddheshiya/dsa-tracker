import apiClient from './client.js';

function getClientTimeZone() {
  try {
    if (typeof Intl !== 'undefined' && Intl.DateTimeFormat) {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    }
  } catch (_) {}
  return 'UTC';
}

/**
 * Analytics API Module
 * Encapsulates all backend analytics endpoints for the DSA Tracker cockpit.
 */
export const analyticsApi = {
  /**
   * Fetch aggregate problem and attempt statistics along with difficulty breakdown
   */
  getSummary: () => {
    return apiClient.get('/analytics/summary');
  },

  /**
   * Fetch topic-wise weakness ranking and struggle ratios
   */
  getTopics: () => {
    return apiClient.get('/analytics/topics');
  },

  /**
   * Fetch weekly practice trend of solved & total attempts over time
   */
  getTrend: (params = {}) => {
    return apiClient.get('/analytics/trend', {
      params: { tz: getClientTimeZone(), ...params },
    });
  },

  /**
   * Fetch daily calendar activity records for the practice heatmap
   * Automatically attaches client detected timezone to eliminate off-by-one date shifts
   * @param {Object} [params] - Optional query parameters
   */
  getHeatmap: (params = {}) => {
    return apiClient.get('/analytics/heatmap', {
      params: { tz: getClientTimeZone(), ...params },
    });
  },

  /**
   * Fetch spaced-repetition revision queue (prepared for Phase 9)
   * @param {Object} [params] - Optional query parameters (e.g. now)
   */
  getRevisionQueue: (params = {}) => {
    return apiClient.get('/analytics/revision-queue', { params });
  },

  /**
   * Fetch in-depth speed, platform, accuracy, and topic mastery analytics
   * @param {Object} [params] - Optional query parameters (e.g. scope: '30d' | '90d' | 'all')
   */
  getAdvanced: (params = {}) => {
    return apiClient.get('/analytics/advanced', {
      params: { tz: getClientTimeZone(), ...params },
    });
  },

  /**
   * Generate Gemini AI study coach insights for the selected scope
   * @param {Object} [payload] - { scope?: '30d' | '90d' | 'all', refresh?: boolean }
   */
  getAiInsights: (payload = {}) => {
    return apiClient.post('/analytics/ai-insights', {
      tz: getClientTimeZone(),
      ...payload,
    });
  },
};

// Named function exports for direct destructuring
export const getSummary = analyticsApi.getSummary;
export const getTopics = analyticsApi.getTopics;
export const getTrend = analyticsApi.getTrend;
export const getHeatmap = analyticsApi.getHeatmap;
export const getRevisionQueue = analyticsApi.getRevisionQueue;
export const getAdvanced = analyticsApi.getAdvanced;
export const getAiInsights = analyticsApi.getAiInsights;

export default analyticsApi;
