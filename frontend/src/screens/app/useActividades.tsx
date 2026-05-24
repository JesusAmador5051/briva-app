import { useState, useEffect, useCallback, useRef } from 'react';
import { getActividades, deleteActividad } from '../../api/actividades';
import { Actividad } from '../../types/actividades.types';
import { toLocalDateString } from '../actividad/utils/fecha';
import { useAppBlocker } from '../../hooks/useAppBlocker';
import { syncScheduledActivities } from '../../hooks/syncScheduledActivities';

export const useActividades = (selectedDate: Date) => {
    const [actividades, setActividades] = useState<Actividad[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const schedulerRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const { enableBlocking, disableBlocking } = useAppBlocker();

    const fetchActividades = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const inicioDia = new Date(selectedDate);
            inicioDia.setHours(0, 0, 0, 0);

            const finDia = new Date(selectedDate);
            finDia.setHours(23, 59, 59, 999);

            const fromUTC = inicioDia.toISOString().split('T')[0];
            const toUTC = finDia.toISOString().split('T')[0];

            const params = fromUTC === toUTC
                ? { date: fromUTC }
                : { from: fromUTC, to: toUTC };

            const data = await getActividades(params);
            const sorted = [...data].sort(
                (a, b) => new Date(a.startDatetime).getTime() - new Date(b.startDatetime).getTime()
            );

            const fechaLocal = toLocalDateString(selectedDate);
            const filtradas = sorted.filter((a) => {
                const fechaActividad = toLocalDateString(new Date(a.startDatetime));
                return fechaActividad === fechaLocal;
            });

            setActividades(filtradas);
        } catch (err: any) {
            setError(err?.response?.data?.message ?? 'Error al cargar actividades');
        } finally {
            setLoading(false);
        }
    }, [selectedDate]);

    // Recargar actividades cada 30s para detectar cambios externos (ej. Postman)
    useEffect(() => {
        fetchActividades();
        const interval = setInterval(() => {
            fetchActividades();
        }, 30_000);
        return () => clearInterval(interval);
    }, [fetchActividades]);

    // ── Sincronizar horarios con el nativo cada vez que carguen actividades ──
    // Esto persiste los rangos en SharedPreferences para que el
    // AccessibilityService pueda bloquear aunque la app esté cerrada
    useEffect(() => {
        if (actividades.length === 0) return;
        syncScheduledActivities(actividades);
    }, [actividades]);

    // ── Scheduler local: respuesta inmediata mientras la app está abierta ──
    useEffect(() => {
        const checkBlocking = () => {
            const now = new Date();
            const hoy = toLocalDateString(now);
            const fechaSeleccionada = toLocalDateString(selectedDate);

            // Solo aplica si estamos viendo actividades de hoy
            if (hoy !== fechaSeleccionada) {
                disableBlocking();
                return;
            }

            const actividadActiva = actividades.find((a) => {
                if (!a.blockedAppsEnabled) return false;
                if (a.status === 'completed') return false;

                const inicio = new Date(a.startDatetime).getTime();
                const fin = inicio + a.estimatedDuration * 60 * 1000;
                const ahora = now.getTime();

                return ahora >= inicio && ahora <= fin;
            });

            if (actividadActiva) {
                enableBlocking();
            } else {
                disableBlocking();
            }
        };

        checkBlocking();
        schedulerRef.current = setInterval(checkBlocking, 30_000);

        return () => {
            if (schedulerRef.current) clearInterval(schedulerRef.current);
            // ← NO llamar disableBlocking() aquí:
            // el nativo (BlockingScheduler) ya controla el estado cuando
            // la app está cerrada. Si lo llamamos al desmontar, desactivaría
            // el bloqueo justo antes de que el nativo tome el control.
        };
    }, [actividades, selectedDate]);

    const eliminarActividad = useCallback(async (id: string): Promise<boolean> => {
        try {
            await deleteActividad(id);
            setActividades(prev => prev.filter(a => a.id !== id));
            return true;
        } catch {
            return false;
        }
    }, []);

    const actualizarActividad = useCallback((actualizada: Actividad) => {
        setActividades(prev =>
            prev.map(a => a.id === actualizada.id ? actualizada : a)
                .sort((a, b) => new Date(a.startDatetime).getTime() - new Date(b.startDatetime).getTime())
        );
    }, []);

    return {
        actividades,
        loading,
        error,
        refetch: fetchActividades,
        eliminarActividad,
        actualizarActividad,
    };
};