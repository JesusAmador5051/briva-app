import api from './axios';
import {
    UserConfig,
    UpdateConfigDto,
    UpdateRoutineModeDto,
    UpdateBlockedAppsDto,
    RoutineMode,
    BlockedApp,
} from '../types/config.types';

export const getConfig = async (): Promise<UserConfig> => {
    const response = await api.get<UserConfig>('/config');
    return response.data;
};

export const updateConfig = async (data: UpdateConfigDto): Promise<UserConfig> => {
    const response = await api.put<UserConfig>('/config', data);
    return response.data;
};

export const getRoutineMode = async (): Promise<RoutineMode> => {
    const response = await api.get('/config/modo-rutina');
    return response.data.routineMode ?? response.data;
};

export const updateRoutineMode = async (routineMode: RoutineMode): Promise<void> => {
    await api.put('/config/modo-rutina', { routineMode });
};

export const getBlockedApps = async (): Promise<BlockedApp[]> => {
    const response = await api.get('/config/bloqueo');
    return response.data.apps ?? response.data;
};

export const updateBlockedApps = async (apps: BlockedApp[]): Promise<void> => {
    await api.put('/config/bloqueo', { apps });
};