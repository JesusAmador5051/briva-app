import { create } from "zustand";
import * as SecureStore from "expo-secure-store";
import * as Notifications from "expo-notifications";
import { AuthTokens } from "../types/auth.types";
import { registerPushToken, removePushToken } from "../api/notifications";
import Constants from "expo-constants";

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoadingSession: boolean;
  setTokens: (tokens: AuthTokens) => Promise<void>;
  clearTokens: () => Promise<void>;
  loadTokens: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  accessToken: null,
  refreshToken: null,
  isAuthenticated: false,
  isLoadingSession: true,

  // Siempre guarda en SecureStore — sesión persistente hasta que el refresh expire
  setTokens: async (tokens) => {
    await SecureStore.setItemAsync("accessToken", tokens.accessToken);
    await SecureStore.setItemAsync("refreshToken", tokens.refreshToken);

    set({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      isAuthenticated: true,
    });

    registerPushToken(tokens.accessToken).catch(() => {});
  },

  clearTokens: async () => {
    try {
      const projectId =
        Constants?.expoConfig?.extra?.eas?.projectId ??
        Constants?.easConfig?.projectId;
      const pushToken = (
        await Notifications.getExpoPushTokenAsync({ projectId })
      ).data;
      const currentAccessToken = get().accessToken;
      if (currentAccessToken) {
        await removePushToken(pushToken, currentAccessToken);
      }
    } catch {
      // Si falla no bloqueamos el logout
    }

    await SecureStore.deleteItemAsync("accessToken");
    await SecureStore.deleteItemAsync("refreshToken");
    set({
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
    });
  },

  loadTokens: async () => {
    try {
      const accessToken = await SecureStore.getItemAsync("accessToken");
      const refreshToken = await SecureStore.getItemAsync("refreshToken");
      if (refreshToken) {
        set({ accessToken, refreshToken, isAuthenticated: true });
        if (accessToken) {
          registerPushToken(accessToken).catch(() => {});
        }
      }
    } finally {
      set({ isLoadingSession: false });
    }
  },
}));