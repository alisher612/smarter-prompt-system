import apiRequest from "./apiClient";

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

const collectionApi = {
  // Retrieve the authenticated user's collections.
  getCollections: (filters = {}, options = {}) =>
    apiRequest(`/collections${buildQuery(filters)}`, {
      signal: options.signal,
    }),

  // Retrieve one collection.
  getCollectionById: (collectionId, options = {}) =>
    apiRequest(`/collections/${encodeURIComponent(collectionId)}`, {
      signal: options.signal,
    }),

  // Create a collection.
  createCollection: (collectionData) =>
    apiRequest("/collections", {
      method: "POST",
      body: collectionData,
    }),

  // Update collection metadata.
  updateCollection: (collectionId, updateData) =>
    apiRequest(`/collections/${encodeURIComponent(collectionId)}`, {
      method: "PATCH",
      body: updateData,
    }),

  // Delete a collection while preserving its prompts.
  deleteCollection: (collectionId) =>
    apiRequest(`/collections/${encodeURIComponent(collectionId)}`, {
      method: "DELETE",
    }),
};

export default collectionApi;
