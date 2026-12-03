import apiRequest from "./apiClient";

const buildQueryString = (params = {}) => {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      query.set(key, String(value));
    }
  });

  const queryString = query.toString();

  return queryString ? `?${queryString}` : "";
};

const adminApi = {
  // System monitoring.
  getSystemHealth: (options = {}) =>
    apiRequest("/admin/system/health", {
      signal: options.signal,
    }),

  getSystemMetrics: (options = {}) =>
    apiRequest("/admin/system/metrics", {
      signal: options.signal,
    }),

  getSystemApiStats: (options = {}) =>
    apiRequest("/admin/system/api-stats", {
      signal: options.signal,
    }),

  getSystemErrors: (options = {}) =>
    apiRequest("/admin/system/errors", {
      signal: options.signal,
    }),

  // Platform settings.
  getPlatformSettings: (options = {}) =>
    apiRequest("/admin/settings", {
      signal: options.signal,
    }),

  updatePlatformSettings: (settings) =>
    apiRequest("/admin/settings", {
      method: "PATCH",
      body: settings,
    }),

  // Platform overview.
  getOverview: (options = {}) =>
    apiRequest("/admin/overview", {
      signal: options.signal,
    }),

  // Admin analytics.
  getUserAnalytics: (params = {}, options = {}) =>
    apiRequest(`/admin/analytics/users${buildQueryString(params)}`, {
      signal: options.signal,
    }),

  getPromptAnalytics: (params = {}, options = {}) =>
    apiRequest(`/admin/analytics/prompts${buildQueryString(params)}`, {
      signal: options.signal,
    }),

  getTemplateAnalytics: (options = {}) =>
    apiRequest("/admin/analytics/templates", {
      signal: options.signal,
    }),

  // User management.
  getUsers: (params = {}, options = {}) =>
    apiRequest(`/admin/users${buildQueryString(params)}`, {
      signal: options.signal,
    }),

  getUserById: (userId, options = {}) =>
    apiRequest(`/admin/users/${encodeURIComponent(userId)}`, {
      signal: options.signal,
    }),

  updateUserStatus: (userId, isActive) =>
    apiRequest(`/admin/users/${encodeURIComponent(userId)}/status`, {
      method: "PATCH",
      body: { isActive },
    }),

  updateUserRole: (userId, role) =>
    apiRequest(`/admin/users/${encodeURIComponent(userId)}/role`, {
      method: "PATCH",
      body: { role },
    }),

  // Prompt template management.
  getTemplates: (params = {}, options = {}) =>
    apiRequest(`/templates${buildQueryString(params)}`, {
      signal: options.signal,
    }),

  getTemplateBySlug: (slug, options = {}) =>
    apiRequest(`/templates/${encodeURIComponent(slug)}`, {
      signal: options.signal,
    }),

  createTemplate: (templateData) =>
    apiRequest("/templates", {
      method: "POST",
      body: templateData,
    }),

  updateTemplate: (slug, templateData) =>
    apiRequest(`/templates/${encodeURIComponent(slug)}`, {
      method: "PATCH",
      body: templateData,
    }),

  deleteTemplate: (slug) =>
    apiRequest(`/templates/${encodeURIComponent(slug)}`, {
      method: "DELETE",
    }),
};

export default adminApi;
