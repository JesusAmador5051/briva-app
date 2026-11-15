import axios from 'axios';
import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';
import { useAuthStore } from '../store/authStore';

const api = axios.create({
  baseURL: Constants.expoConfig?.extra?.apiUrl,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Un solo refresh en vuelo: si varias peticiones reciben 401 a la vez,
// todas esperan la misma promesa y no se gasta el refreshToken dos veces.
let refreshPromise: Promise<{ accessToken: string; refreshToken: string }> | null = null;

api.interceptors.request.use(async (config) => {
  let token = useAuthStore.getState().accessToken;

  if (!token) {
    token = await SecureStore.getItemAsync('accessToken');
  }

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        let refreshToken = useAuthStore.getState().refreshToken;

        if (!refreshToken) {
          refreshToken = await SecureStore.getItemAsync('refreshToken');
        }

        if (!refreshToken) throw new Error('No refresh token');

        if (!refreshPromise) {
          refreshPromise = axios
            .post(`${Constants.expoConfig?.extra?.apiUrl}/auth/refresh`, { refreshToken })
            .then((r) => r.data)
            .finally(() => {
              refreshPromise = null;
            });
        }

        const data = await refreshPromise;

        await SecureStore.setItemAsync('accessToken', data.accessToken);
        await SecureStore.setItemAsync('refreshToken', data.refreshToken);

        await useAuthStore.getState().setTokens(data);

        originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;
        return api(originalRequest);
      } catch (refreshError: any) {
        const status = refreshError?.response?.status;

        // Solo cerramos sesión si el servidor rechazó el refresh
        // (o no hay refreshToken). Un fallo de red no debe sacar al usuario.
        const sesionInvalida =
          status === 400 ||
          status === 401 ||
          status === 403 ||
          refreshError?.message === 'No refresh token';

        if (sesionInvalida) {
          await SecureStore.deleteItemAsync('accessToken');
          await SecureStore.deleteItemAsync('refreshToken');
          await useAuthStore.getState().clearTokens();
        }
      }
    }

    throw error;
  }
);

export default api;