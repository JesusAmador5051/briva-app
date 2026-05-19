import { create } from "zustand";
import * as SecureStore from "expo-secure-store";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { AuthTokens } from "../types/auth.types";
import { registerPushToken, removePushToken } from "../api/notifications";
import Constants from "expo-constants";

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoadingSession: boolean;
  setTokens: (tokens: AuthTokens, keepSession?: boolean) => Promise<void>;
  clearTokens: () => Promise<void>;
  loadTokens: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  accessToken: null,
  refreshToken: null,
  isAuthenticated: false,
  isLoadingSession: true,

  setTokens: async (tokens, keepSession = false) => {
    if (keepSession) {
      await SecureStore.setItemAsync("accessToken", tokens.accessToken);
      await SecureStore.setItemAsync("refreshToken", tokens.refreshToken);
    }

    set({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      isAuthenticated: true,
    });

    // Registrar token de dispositivo para push notifications
    // si falla no interrumpe el login
    registerPushToken(tokens.accessToken).catch(() => {});
  },

  clearTokens: async () => {
    // Eliminar token del dispositivo antes de limpiar credenciales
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
        // Si ya había sesión guardada, re-registrar el token por si cambió
        registerPushToken(accessToken).catch(() => {});
      }
    } finally {
      set({ isLoadingSession: false });
    }
  },
}));
