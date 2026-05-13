import { useState, useEffect, useCallback } from 'react';
import { getActividades, deleteActividad, updateActividad } from '../../api/actividades';
import { Actividad } from '../../types/actividades.types';

export const useActividades = (selectedDate: Date) => {
    const [actividades, setActividades] = useState<Actividad[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const toLocalDateString = (date: Date): string => {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const d = String(date.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    };

    const fetchActividades = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await getActividades({ date: toLocalDateString(selectedDate) });
            const sorted = [...data].sort(
                (a, b) => new Date(a.startDatetime).getTime() - new Date(b.startDatetime).getTime()
            );
            setActividades(sorted);
        } catch (err: any) {
            setError(err?.response?.data?.message ?? 'Error al cargar actividades');
        } finally {
            setLoading(false);
        }
    }, [selectedDate]);

    useEffect(() => {
        fetchActividades();
    }, [fetchActividades]);

    // ── Eliminar ──
    const eliminarActividad = useCallback(async (id: string): Promise<boolean> => {
        try {
            await deleteActividad(id);
            setActividades(prev => prev.filter(a => a.id !== id));
            return true;
        } catch (err: any) {
            return false;
        }
    }, []);

    // ── Actualizar localmente tras editar ──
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