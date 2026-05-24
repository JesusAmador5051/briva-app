import api from './axios';
import { Actividad, CrearActividad,GetActividadesParams,ListadoActividadesResponse, ActividadResponse } from '../types/actividades.types';

export const createActividad = async (data:CrearActividad): Promise<Actividad> => {
    const response = await api.post<Actividad>('/actividades',data)
    return response.data;
}

export const getActividades = async (params?: GetActividadesParams): Promise<Actividad[]> => {
    const response = await api.get('/actividades', { params });
    // Si el backend devuelve [] directo, o { data: [] }
    return Array.isArray(response.data) ? response.data : response.data.data ?? [];
};
export const getActividadById = async (id: string): Promise<Actividad> => {
    const response = await api.get(`/actividades/${id}`);
    // Si el backend devuelve directo o envuelto en data
    return response.data.data ?? response.data;
};

export const updateActividad = async (id: string, data: Partial<CrearActividad>): Promise<void> => {
    await api.patch(`/actividades/${id}`, data);
};

export const deleteActividad = async (id: string): Promise<void> => {
    await api.delete(`/actividades/${id}`);
};

// ── HU-08: Actividades atrasadas ─────────────────────────────────────────────
import { AtrasadasResponse, SiguienteEspacioResponse, GetAtrasadasParams, ReprogramarBody } from '../types/actividades.types';

export const getAtrasadas = async (params?: GetAtrasadasParams): Promise<AtrasadasResponse> => {
    const response = await api.get<AtrasadasResponse>('/actividades/atrasadas', { params });
    return response.data;
};

export const getSiguienteEspacio = async (id: string): Promise<SiguienteEspacioResponse> => {
    const response = await api.get<SiguienteEspacioResponse>(`/actividades/${id}/siguiente-espacio`);
    return response.data;
};

export const reprogramarActividad = async (id: string, body: ReprogramarBody): Promise<Actividad> => {
    const response = await api.put<Actividad>(`/actividades/${id}/reprogramar`, body);
    return response.data;
};

export const posponerActividad = async (id: string): Promise<Actividad> => {
    const response = await api.put<Actividad>(`/actividades/${id}/posponer`);
    return response.data;
};
