import { useState, useEffect, useCallback } from 'react';
import { getActividades } from '../../api/actividades';
import { Actividad } from '../../types/actividades.types';

export const useActividades = (selectedDate: Date) => {
    const [actividades, setActividades] = useState<Actividad[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Formatea Date → 'YYYY-MM-DD' en hora local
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
            console.log('ERROR COMPLETO:', err);
            console.log('STACK:', err?.stack);
            setError(err?.response?.data?.message ?? 'Error al cargar actividades');
        } finally {
            setLoading(false);
        }
    }, [selectedDate]);

    useEffect(() => {
        fetchActividades();
    }, [fetchActividades]);

    return { actividades, loading, error, refetch: fetchActividades };
};