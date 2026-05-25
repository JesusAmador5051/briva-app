import api from './axios';

export interface GoogleCalendarStatus {
    connected: boolean;
    syncEnabled: boolean;
    lastSyncAt: string | null;
    lastError: string | null;
}

export const getGoogleCalendarStatus = async (): Promise<GoogleCalendarStatus> => {
    const response = await api.get<GoogleCalendarStatus>('/google-calendar/status');
    return response.data;
};

export const connectGoogleCalendar = async (code: string): Promise<void> => {
    await api.post('/google-calendar/connect', { code });
};

export const disconnectGoogleCalendar = async (): Promise<void> => {
    await api.delete('/google-calendar/disconnect');
};