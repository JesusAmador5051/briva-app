import { useState } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface Props {
    /** Nombre del concepto que se explica (ej. "Pomodoro") */
    titulo: string;
    /** Explicación breve, 1 o 2 frases */
    descripcion: string;
    size?: number;
    color?: string;
    style?: StyleProp<ViewStyle>;
}

/**
 * Ícono "i" que abre una explicación corta.
 * Mejoras 08 y 44: explicar términos (Pomodoro, modo estricto, desbloqueo manual)
 * y reemplazar textos largos por una ayuda opcional.
 */
export default function InfoTooltip({ titulo, descripcion, size = 18, color = '#1FA9A6', style }: Props) {
    const [visible, setVisible] = useState(false);

    return (
        <>
            <TouchableOpacity
                onPress={() => setVisible(true)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityRole="button"
                accessibilityLabel={`Qué es ${titulo}`}
                style={style}
            >
                <Ionicons name="information-circle-outline" size={size} color={color} />
            </TouchableOpacity>

            <Modal visible={visible} transparent animationType="fade" onRequestClose={() => setVisible(false)}>
                <TouchableOpacity style={s.overlay} activeOpacity={1} onPress={() => setVisible(false)} />
                <View style={s.card}>
                    <View style={s.header}>
                        <Ionicons name="information-circle" size={22} color="#1FA9A6" />
                        <Text style={s.titulo}>{titulo}</Text>
                    </View>
                    <Text style={s.descripcion}>{descripcion}</Text>
                    <TouchableOpacity style={s.btn} onPress={() => setVisible(false)}>
                        <Text style={s.btnText}>Entendido</Text>
                    </TouchableOpacity>
                </View>
            </Modal>
        </>
    );
}

const s = StyleSheet.create({
    overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)' },
    card: {
        position: 'absolute', top: '28%', left: 32, right: 32,
        backgroundColor: '#fff', borderRadius: 24, padding: 22, gap: 12,
        shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 20, elevation: 12,
    },
    header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    titulo: { flex: 1, fontSize: 18, fontWeight: '800', color: '#0D1B3E' },
    descripcion: { fontSize: 14, color: '#555', lineHeight: 21 },
    btn: { backgroundColor: '#E8FFFF', borderRadius: 12, paddingVertical: 12, alignItems: 'center', marginTop: 4 },
    btnText: { color: '#1FA9A6', fontWeight: '700', fontSize: 15 },
});