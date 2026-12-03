import apiRequest from "./apiClient";

const dashboardApi = {
  // Retrieve workspace overview statistics.
  getOverview: (options = {}) =>
    apiRequest("/dashboard/overview", {
      signal: options.signal,
    }),

  // Retrieve prompt category distribution.
  getCategories: (options = {}) =>
    apiRequest("/dashboard/categories", {
      signal: options.signal,
    }),

  // Retrieve the five most recently updated prompts.
  getRecentPrompts: (options = {}) =>
    apiRequest("/dashboard/recent-prompts", {
      signal: options.signal,
    }),

  // Retrieve the ten most recent prompt activities.
  getRecentActivity: (options = {}) =>
    apiRequest("/dashboard/activity", {
      signal: options.signal,
    }),
};

export default dashboardApi;