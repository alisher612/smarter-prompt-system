
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import authApi from "@/lib/api/authApi";
import { ApiClientError } from "@/lib/api/apiClient";
import MaintenanceScreen from "@/components/MaintenanceScreen";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isMaintenanceMode, setIsMaintenanceMode] = useState(false);
  const [maintenanceMessage, setMaintenanceMessage] = useState("");

  const refreshUser = useCallback(async (signal) => {
    try {
      const response = await authApi.getMe({ signal });

      setUser(response.data.user);
      setIsMaintenanceMode(false);
      setMaintenanceMessage("");

      return response.data.user;
    } catch (error) {
      if (error.name === "AbortError") {
        return null;
      }

      if (
        error instanceof ApiClientError &&
        error.status === 401
      ) {
        setUser(null);
        setIsMaintenanceMode(false);
        setMaintenanceMessage("");
        return null;
      }

      if (
        error instanceof ApiClientError &&
        error.status === 503
      ) {
        setUser(null);
        setIsMaintenanceMode(true);
        setMaintenanceMessage(error.message);
        return null;
      }

      setUser(null);
      throw error;
    }
  }, []);

  useEffect(() => {
    const handleMaintenance = (event) => {
      setMaintenanceMessage(
        event.detail?.message ||
          "The platform is temporarily unavailable."
      );
      setIsMaintenanceMode(true);
    };

    window.addEventListener("sps:maintenance", handleMaintenance);

    return () => {
      window.removeEventListener(
        "sps:maintenance",
        handleMaintenance
      );
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    const initializeAuth = async () => {
      try {
        await refreshUser(controller.signal);
      } catch (error) {
        console.error(
          "Authentication initialization failed:",
          error
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    initializeAuth();

    return () => {
      controller.abort();
    };
  }, [refreshUser]);

  const retryMaintenance = useCallback(async () => {
    try {
      await refreshUser();
    } catch (error) {
      console.error("Maintenance retry failed:", error);
    }
  }, [refreshUser]);

  const register = useCallback(async (userData) => {
    const response = await authApi.register(userData);

    setUser(response.data.user);

    return response;
  }, []);

  const login = useCallback(async (credentials) => {
    const response = await authApi.login(credentials);

    setUser(response.data.user);

    return response;
  }, []);

  const logout = useCallback(async () => {
    await authApi.logout();

    setUser(null);
  }, []);

  const updateProfile = useCallback(async (profileData) => {
    const response = await authApi.updateProfile(profileData);

    setUser(response.data.user);

    return response;
  }, []);

  const changePassword = useCallback(async (passwordData) => {
    return authApi.changePassword(passwordData);
  }, []);

  const value = {
    user,
    isAuthenticated: Boolean(user),
    isLoading,
    isMaintenanceMode,
    register,
    login,
    logout,
    refreshUser,
    updateProfile,
    changePassword,
  };

  if (isMaintenanceMode && user?.role !== "admin") {
    return (
      <AuthContext.Provider value={value}>
        <MaintenanceScreen
          message={maintenanceMessage}
          onRetry={retryMaintenance}
        />
      </AuthContext.Provider>
    );
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside an AuthProvider."
    );
  }

  return context;
}
