import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { AuthTokens } from '../types/auth.types';

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoadingSession: boolean; // ← nuevo
  setTokens: (tokens: AuthTokens, keepSession?: boolean) => Promise<void>;
  clearTokens: () => Promise<void>;
  loadTokens: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  refreshToken: null,
  isAuthenticated: false,
  isLoadingSession: true,

  setTokens: async (tokens, keepSession = false) => {

    if (keepSession) {
      await SecureStore.setItemAsync('accessToken', tokens.accessToken);
      await SecureStore.setItemAsync('refreshToken', tokens.refreshToken);
    }

    set({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      isAuthenticated: true,
    });
  },

  clearTokens: async () => {
    await SecureStore.deleteItemAsync('accessToken');
    await SecureStore.deleteItemAsync('refreshToken');
    set({
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
    });
  },

  loadTokens: async () => {
    try {
      const accessToken = await SecureStore.getItemAsync('accessToken');
      const refreshToken = await SecureStore.getItemAsync('refreshToken');
      if (refreshToken) {
        set({ accessToken, refreshToken, isAuthenticated: true });
      }
    } finally {
      set({ isLoadingSession: false }); // ← siempre se apaga, haya o no sesión
    }
  },
}));