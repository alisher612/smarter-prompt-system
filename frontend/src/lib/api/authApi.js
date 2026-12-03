
import apiRequest from "./apiClient";

const authApi = {
  register: (userData) =>
    apiRequest("/auth/register", {
      method: "POST",
      body: userData,
    }),

  login: (credentials) =>
    apiRequest("/auth/login", {
      method: "POST",
      body: credentials,
    }),

  logout: () =>
    apiRequest("/auth/logout", {
      method: "POST",
    }),

  getMe: (options = {}) =>
    apiRequest("/auth/me", {
      signal: options.signal,
    }),

  updateProfile: (profileData) =>
    apiRequest("/auth/profile", {
      method: "PATCH",
      body: profileData,
    }),

  changePassword: (passwordData) =>
    apiRequest("/auth/change-password", {
      method: "PATCH",
      body: passwordData,
    }),
};

export default authApi;
