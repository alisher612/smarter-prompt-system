import apiRequest from "./apiClient";

// Build query strings without including empty values.
const buildQuery = (filters = {}) => {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value));
    }
  });

  const query = params.toString();

  return query ? `?${query}` : "";
};

const promptLibraryApi = {
  // Retrieve saved prompts with filters and pagination.
  getPrompts: (filters = {}, options = {}) =>
    apiRequest(`/library${buildQuery(filters)}`, {
      signal: options.signal,
    }),

  // Retrieve one saved prompt.
  getPromptById: (promptId, options = {}) =>
    apiRequest(`/library/${encodeURIComponent(promptId)}`, {
      signal: options.signal,
    }),

  // Save a new prompt.
  createPrompt: (promptData) =>
    apiRequest("/library", {
      method: "POST",
      body: promptData,
    }),

  // Update prompt metadata.
  updateMetadata: (promptId, updateData) =>
    apiRequest(`/library/${encodeURIComponent(promptId)}/metadata`, {
      method: "PATCH",
      body: updateData,
    }),

  // Update prompt content and create a new version.
  updateContent: (promptId, updateData) =>
    apiRequest(`/library/${encodeURIComponent(promptId)}/content`, {
      method: "PATCH",
      body: updateData,
    }),

  // Update favorite status.
  updateFavorite: (promptId, isFavorite) =>
    apiRequest(`/library/${encodeURIComponent(promptId)}/favorite`, {
      method: "PATCH",
      body: { isFavorite },
    }),

  // Retrieve prompt version history.
  getVersions: (promptId, filters = {}, options = {}) =>
    apiRequest(
      `/library/${encodeURIComponent(promptId)}/versions${buildQuery(filters)}`,
      { signal: options.signal }
    ),

  // Restore a historical version.
  restoreVersion: (promptId, versionNumber, changeNote = "") =>
    apiRequest(`/library/${encodeURIComponent(promptId)}/restore`, {
      method: "POST",
      body: { versionNumber, changeNote },
    }),

  // Delete a saved prompt and its version history.
  deletePrompt: (promptId) =>
    apiRequest(`/library/${encodeURIComponent(promptId)}`, {
      method: "DELETE",
    }),
};

export default promptLibraryApi;
