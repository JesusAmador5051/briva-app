import api from './axios';
import { TimerSession, PauseTimerDto } from '../types/timer.types';

export const iniciarTimer = async (activityId: string): Promise<TimerSession> => {
    const response = await api.post<TimerSession>('/temporizador/iniciar', { activityId });
    return response.data;
};

export const pausarTimer = async (id: string, data: PauseTimerDto): Promise<TimerSession> => {
    const response = await api.put<TimerSession>(`/temporizador/${id}/pausar`, data);
    return response.data;
};

export const reanudarTimer = async (id: string): Promise<TimerSession> => {
    const response = await api.put<TimerSession>(`/temporizador/${id}/reanudar`);
    return response.data;
};

export const finalizarTimer = async (id: string): Promise<TimerSession> => {
    const response = await api.put<TimerSession>(`/temporizador/${id}/finalizar`);
    return response.data;
};

export const getEstadoTimer = async (activityId: string): Promise<TimerSession> => {
    const response = await api.get<TimerSession>(`/temporizador/${activityId}/estado`);
    return response.data;
};

export const saltarFaseTimer = async (sessionId: string): Promise<TimerSession> => {
    const response = await api.put<TimerSession>(`/temporizador/${sessionId}/siguiente`); 
    return response.data;
};