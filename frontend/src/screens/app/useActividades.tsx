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

    // Distinguimos la carga inicial (muestra spinner) de los refetch silenciosos
    const fetchActividades = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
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
            // Si es 401 el interceptor de axios ya hizo refresh o deslogueó.
            // Solo mostramos error si NO es un 401 (para no romper la UI en polls silenciosos)
            if (err?.response?.status !== 401) {
                setError(err?.response?.data?.message ?? 'Error al cargar actividades');
            }
        } finally {
            if (!silent) setLoading(false);
        }
    }, [selectedDate]);

    // Carga inicial con spinner
    useEffect(() => {
        fetchActividades(false);
    }, [fetchActividades]);

    // Poll silencioso cada 30s — no muestra loading ni borra la lista actual
    useEffect(() => {
        const interval = setInterval(() => {
            fetchActividades(true);
        }, 30_000);
        return () => clearInterval(interval);
    }, [fetchActividades]);

    // ── Sincronizar horarios con el nativo cada vez que carguen actividades ──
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
        refetch: () => fetchActividades(false),
        eliminarActividad,
        actualizarActividad,
    };
};
