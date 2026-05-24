import api from './axios';

export interface GamificacionSummary {
    xp: number;
    currentStreak: number;
    rewardsEnabled: boolean;
}

export interface XpBreakdown {
    verification: number;
    questions: number;
    pomodoro: number;
    total: number;
}

export interface HistorialEntry {
    activityId: string;
    title: string;
    completedAt: string;
    xpEarned: number;
    xpBreakdown: XpBreakdown | null;
}

export interface HistorialResponse {
    data: HistorialEntry[];
    total: number;
    page: number;
    limit: number;
}

export const getGamificacionSummary = async (): Promise<GamificacionSummary> => {
    const response = await api.get<GamificacionSummary>('/gamificacion/xp');
    return response.data;
};

export const getHistorial = async (page = 1, limit = 10): Promise<HistorialResponse> => {
    const response = await api.get<HistorialResponse>('/gamificacion/historial', {
        params: { page, limit },
    });
    return response.data;
};