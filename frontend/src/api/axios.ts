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

api.interceptors.request.use(async (config) => {
    let token = useAuthStore.getState().accessToken;
    console.log('TOKEN DEL STORE:', token);

    if (!token) {
        token = await SecureStore.getItemAsync('accessToken');
        console.log('TOKEN DE SECURESTORE:', token);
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

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {

        let refreshToken = useAuthStore.getState().refreshToken;

        if (!refreshToken) {
          refreshToken = await SecureStore.getItemAsync('refreshToken');
        }

        if (!refreshToken) throw new Error('No refresh token');

        const { data } = await axios.post(
          `${Constants.expoConfig?.extra?.apiUrl}/auth/refresh`,
          { refreshToken }
        );

        await SecureStore.setItemAsync('accessToken', data.accessToken);
        await SecureStore.setItemAsync('refreshToken', data.refreshToken);

        useAuthStore.getState().setTokens(data, true);

        originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;
        return api(originalRequest);

      } catch {
        await SecureStore.deleteItemAsync('accessToken');
        await SecureStore.deleteItemAsync('refreshToken');
        useAuthStore.getState().clearTokens();
      }
    }

    return Promise.reject(error);
  }
);


export default api;