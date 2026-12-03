import apiRequest from "./apiClient";

const promptTemplateApi = {
  getTemplates: (filters = {}) => {
    const params = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        params.set(key, String(value));
      }
    });

    const query = params.toString();

    return apiRequest(
      `/templates${query ? `?${query}` : ""}`
    );
  },

  getTemplateBySlug: (slug) =>
    apiRequest(`/templates/${encodeURIComponent(slug)}`),

  useTemplate: (slug, values = {}) =>
    apiRequest(`/templates/${encodeURIComponent(slug)}/use`, {
      method: "POST",
      body: { values },
    }),
};

export default promptTemplateApi;