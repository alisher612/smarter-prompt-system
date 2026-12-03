import apiRequest from "./apiClient";

const promptBuilderApi = {
  buildPrompt: (requirements) =>
    apiRequest("/prompts/build", {
      method: "POST",
      body: requirements,
    }),
};

export default promptBuilderApi;