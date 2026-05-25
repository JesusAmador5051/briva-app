import { NativeModules } from 'react-native';
import { Actividad } from '../types/actividades.types';

const AppBlocker = NativeModules.AppBlocker;


export const syncScheduledActivities = async (actividades: Actividad[]): Promise<void> => {
    try {
        if (!AppBlocker) return;
        const payload = actividades
            .filter(a => a.blockedAppsEnabled && a.status !== 'completed')
            .map(a => ({
                startMs: new Date(a.startDatetime).getTime(),
                durationMs: a.estimatedDuration * 60 * 1000,
                nombre: a.title,
            }));
        await AppBlocker.setScheduledActivities(JSON.stringify(payload));
    } catch (e) {
        console.warn('Error sincronizando horarios:', e);
    }
};