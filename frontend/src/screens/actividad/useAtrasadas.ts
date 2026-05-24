import { useState, useCallback } from 'react';
import {
    getAtrasadas,
    getSiguienteEspacio,
    reprogramarActividad,
    posponerActividad,
    deleteActividad,
} from '../../api/actividades';
import { Actividad } from '../../types/actividades.types';

export const useAtrasadas = () => {
    const [actividades, setActividades] = useState<Actividad[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchAtrasadas = useCallback(async (page = 1, limit = 20) => {
        setLoading(true);
        setError(null);
        try {
            const res = await getAtrasadas({ page, limit });
            setActividades(res.data);
            setTotal(res.total);
        } catch (err: any) {
            setError(err?.response?.data?.message ?? 'Error al cargar actividades atrasadas');
        } finally {
            setLoading(false);
        }
    }, []);

    // Devuelve la fecha sugerida en UTC ISO string
    const obtenerSugerencia = useCallback(async (id: string): Promise<string | null> => {
        try {
            const res = await getSiguienteEspacio(id);
            return res.suggestedDatetime;
        } catch {
            return null;
        }
    }, []);

    const reprogramar = useCallback(async (id: string, newDatetime: string): Promise<boolean> => {
        try {
            const actualizada = await reprogramarActividad(id, { newDatetime });
            setActividades(prev => prev.filter(a => a.id !== id));
            setTotal(prev => prev - 1);
            return true;
        } catch {
            return false;
        }
    }, []);

    const posponer = useCallback(async (id: string): Promise<boolean> => {
        try {
            const actualizada = await posponerActividad(id);
            // Actualizar la tarjeta en lugar de eliminarla
            setActividades(prev =>
                prev.map(a => a.id === id ? actualizada : a)
            );
            return true;
        } catch {
            return false;
        }
    }, []);

    const eliminar = useCallback(async (id: string): Promise<boolean> => {
        try {
            await deleteActividad(id);
            setActividades(prev => prev.filter(a => a.id !== id));
            setTotal(prev => prev - 1);
            return true;
        } catch {
            return false;
        }
    }, []);

    return {
        actividades,
        total,
        loading,
        error,
        fetchAtrasadas,
        obtenerSugerencia,
        reprogramar,
        posponer,
        eliminar,
    };
};
