import apiRequest from "./apiClient";

const promptOptimizerApi = {
  optimizePrompt: (requirements) =>
    apiRequest("/prompts/optimize", {
      method: "POST",
      body: requirements,
    }),
};

export default promptOptimizerApi;