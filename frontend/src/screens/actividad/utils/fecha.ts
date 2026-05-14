import { Alert } from "react-native";

export const toLocalDateString = (date: Date): string => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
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