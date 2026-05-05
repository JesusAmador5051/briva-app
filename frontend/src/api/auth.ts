import api from './axios';
import { LoginPayload, RegisterPayload, AuthResponse } from '../types/auth.types';


// Llama a http://localhost:3000/api/auth/login
// Manda { email, password }
// Regresa { message, accessToken, refreshToken }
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