import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Actividad } from '../../../types/actividades.types';
import { PRIORITY_PILL } from '../constants/actividades.cons';

// Cápsula de prioridad: 3 banderitas = alta, 2 = media, 1 = baja
export default function PriorityPill({ priority }: { priority: Actividad['priority'] }) {
    const cfg = PRIORITY_PILL[priority] ?? PRIORITY_PILL.low;

    return (
        <View style={[styles.pill, { backgroundColor: cfg.bg }]}>
            <View style={styles.flags}>
                {Array.from({ length: cfg.flags }).map((_, i) => (
                    <Ionicons key={i} name="flag" size={10} color={cfg.fg} />
                ))}
            </View>
            <Text style={[styles.label, { color: cfg.fg }]}>{cfg.label}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    pill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        borderRadius: 999,
        paddingHorizontal: 9,
        paddingVertical: 3,
    },
    flags: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 1,
    },
    label: {
        fontSize: 11,
        fontWeight: '700',
    },
});