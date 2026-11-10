import { NativeModules } from 'react-native';
import { Actividad } from '../types/actividades.types';

const AppBlocker = NativeModules.AppBlocker;

// Guardamos el último contenido enviado al nativo. useActividades refresca
// cada 30s y crea un arreglo nuevo aunque los datos sean iguales; sin esto
// se reenviaba (y se relanzaba el foreground service) en cada refresco.
let ultimoPayload: string | null = null;

export const syncScheduledActivities = async (actividades: Actividad[]): Promise<void> => {
    try {
        if (!AppBlocker) return;
        const payload = JSON.stringify(
            actividades
                .filter(a => a.blockedAppsEnabled && a.status !== 'completed')
                .map(a => ({
                    startMs: new Date(a.startDatetime).getTime(),
                    durationMs: a.estimatedDuration * 60 * 1000,
                    nombre: a.title,
                }))
        );

        if (payload === ultimoPayload) return; // nada cambió

        await AppBlocker.setScheduledActivities(payload);
        ultimoPayload = payload; // solo se guarda si el envío salió bien
    } catch (e) {
        console.warn('Error sincronizando horarios:', e);
    }
};