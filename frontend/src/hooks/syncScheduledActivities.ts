import { NativeModules } from 'react-native';
import { Actividad } from '../types/actividades.types';

const AppBlocker = NativeModules.AppBlocker;

/**
 * Guarda los rangos horarios de actividades con bloqueo en SharedPreferences.
 * El AccessibilityService los leerá para bloquear apps aunque la app esté cerrada.
 * Es una función pura (sin hooks) para poder llamarla desde cualquier lugar.
 */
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