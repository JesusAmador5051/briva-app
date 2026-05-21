import { Alert } from "react-native";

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