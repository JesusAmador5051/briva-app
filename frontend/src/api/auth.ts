import api from './axios';
import { LoginPayload, RegisterPayload, AuthResponse } from '../types/auth.types';

export const loginApi = async (data: LoginPayload): Promise<AuthResponse> => {
  const response = await api.post<AuthResponse>('/auth/login', data);
  return response.data;
};

export const registerApi = async (data: RegisterPayload): Promise<AuthResponse> => {
  const response = await api.post<AuthResponse>('/auth/register', data);
  return response.data;
};

export const logoutApi = async (): Promise<void> => {
  await api.post('/auth/logout');
};

