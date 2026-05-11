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
    const response = await api.get<ActividadResponse>(`/actividades/${id}`);
    return response.data.data;
};


export const updateActividad = async (id: string, data: Partial<CrearActividad>): Promise<Actividad> => {
    const response = await api.patch<ActividadResponse>(`/actividades/${id}`, data);
    return response.data.data;
};

export const deleteActividad = async (id: string): Promise<void> => {
    await api.delete(`/actividades/${id}`);
};