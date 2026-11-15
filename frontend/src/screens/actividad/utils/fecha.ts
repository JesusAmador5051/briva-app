import { Alert } from "react-native";
import * as SecureStore from "expo-secure-store";

export const formatearFechaLocal = (fecha: Date): string => {
    const y = fecha.getFullYear();
    const m = String(fecha.getMonth() + 1).padStart(2, '0');
    const d = String(fecha.getDate()).padStart(2, '0');
    const h = String(fecha.getHours()).padStart(2, '0');
    const min = String(fecha.getMinutes()).padStart(2, '0');
    const s = String(fecha.getSeconds()).padStart(2, '0');

    const offsetMin = fecha.getTimezoneOffset();
    const offsetSign = offsetMin <= 0 ? '+' : '-';
    const absOffset = Math.abs(offsetMin);
    const offsetH = String(Math.floor(absOffset / 60)).padStart(2, '0');
    const offsetM = String(absOffset % 60).padStart(2, '0');

    return `${y}-${m}-${d}T${h}:${min}:${s}${offsetSign}${offsetH}:${offsetM}`;
};

export const toLocalDateString = (fecha: Date): string => {
    const y = fecha.getFullYear();
    const m = String(fecha.getMonth() + 1).padStart(2, '0');
    const d = String(fecha.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
};

export const validarFechaHora = (nuevaFechaHora: Date): boolean => {
    const ahora = new Date();
    if (nuevaFechaHora < ahora) {
        Alert.alert(
            'Fecha u hora inválida',
            'No puedes seleccionar una fecha u hora que ya pasó.',
            [{ text: 'Entendido', style: 'default' }]
        );
        return false;
    }
    return true;
};

// ── Mejora 36: atraso en lenguaje natural ────────────────────────────────────
const plural = (n: number, singular: string, plural: string) =>
    `${n} ${n === 1 ? singular : plural}`;

/** "Atrasada por 1 día", "Atrasada por 3 horas", "Atrasada por 25 min" */
export const textoAtraso = (inicioIso: string, ahora: Date = new Date()): string => {
    const minutos = Math.floor((ahora.getTime() - new Date(inicioIso).getTime()) / 60000);
    if (minutos < 1) return 'Atrasada hace un momento';
    if (minutos < 60) return `Atrasada por ${minutos} min`;
    const horas = Math.floor(minutos / 60);
    if (horas < 24) return `Atrasada por ${plural(horas, 'hora', 'horas')}`;
    const dias = Math.floor(horas / 24);
    if (dias < 7) return `Atrasada por ${plural(dias, 'día', 'días')}`;
    const semanas = Math.floor(dias / 7);
    return `Atrasada por ${plural(semanas, 'semana', 'semanas')}`;
};

// ── Mejora 47: detección de cambio de zona horaria ───────────────────────────
const CLAVE_ZONA = 'lastTimeZone';

export const zonaHorariaActual = (): string =>
    Intl.DateTimeFormat().resolvedOptions().timeZone;

export interface CambioZonaHoraria {
    cambio: boolean;
    anterior: string | null;
    actual: string;
}

/**
 * Compara la zona actual del dispositivo con la última guardada.
 * No guarda nada: llama a `guardarZonaActual()` cuando el usuario
 * acepte o ignore el aviso, para no repetirlo.
 */
export const detectarCambioZonaHoraria = async (): Promise<CambioZonaHoraria> => {
    const actual = zonaHorariaActual();
    let anterior: string | null = null;
    try {
        anterior = await SecureStore.getItemAsync(CLAVE_ZONA);
    } catch { /* si falla, tratamos como primera vez */ }
    return { cambio: !!anterior && anterior !== actual, anterior, actual };
};

export const guardarZonaActual = async (): Promise<void> => {
    try {
        await SecureStore.setItemAsync(CLAVE_ZONA, zonaHorariaActual());
    } catch { /* no bloquea la app */ }
};