import * as SecureStore from 'expo-secure-store';
import type { ImagePickerAsset } from 'expo-image-picker';
import type { Actividad } from '../../types/actividades.types';

export type Captura = Pick<ImagePickerAsset, 'uri' | 'width' | 'height'>;
type Etapa = 'Cámara abierta' | 'Galería abierta' | 'Foto recibida' | 'Vista previa cargada' | 'Error al cargar la vista previa';

export type CapturaPendiente = {
    actividad: Actividad;
    foto?: Captura;
    etapa?: Etapa;
};

const CLAVE = 'fotoPendiente';

export async function leerCapturaPendiente(): Promise<CapturaPendiente | null> {
    const raw = await SecureStore.getItemAsync(CLAVE);
    return raw ? JSON.parse(raw) : null;
}

export async function guardarCapturaPendiente(pendiente: CapturaPendiente | null) {
    try {
        if (pendiente) {
            await SecureStore.setItemAsync(CLAVE, JSON.stringify(pendiente));
        } else {
            await SecureStore.deleteItemAsync(CLAVE);
        }
    } catch (error) {
        console.warn('No se pudo actualizar la captura pendiente:', error);
    }
}
