import apiRequest from "./apiClient";

const promptComparisonApi = {
  comparePrompts: (requirements) =>
    apiRequest("/comparisons/run", {
      method: "POST",
      body: requirements,
    }),
};

export default promptComparisonApi;