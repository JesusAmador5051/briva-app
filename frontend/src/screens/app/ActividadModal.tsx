import {
    Modal,
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    Alert,
    ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Actividad } from '../../types/actividades.types';
import { CATEGORIA_LABEL, STATUS_CONFIG, VERIFICACION_LABEL, PRIORITY_CONFIG } from '../actividad/constants/actividades.cons';


const horaLabel = (isoString: string) => {
    const d = new Date(isoString);
    const h = d.getHours();
    const m = d.getMinutes();
    return m === 0 ? `${h}:00` : `${h}:${String(m).padStart(2, '0')}`;
};

const duracionLabel = (minutos: number) => {
    if (minutos < 60) return `${minutos} min`;
    const h = Math.floor(minutos / 60);
    const m = minutos % 60;
    return m === 0 ? `${h}h` : `${h}h ${m}min`;
};

interface Props {
    actividad: Actividad | null;
    visible: boolean;
    onClose: () => void;
    onEliminar: (id: string) => Promise<boolean>;
    onEditar: (actividad: Actividad) => void;
    onTimer: (actividad: Actividad) => void;
}

export default function ActividadModal({ actividad, visible, onClose, onEliminar, onEditar, onTimer }: Props) {
    if (!actividad) return null;

    const status = STATUS_CONFIG[actividad.status];
    const prio = PRIORITY_CONFIG[actividad.priority];

    const handleEliminar = () => {
        Alert.alert(
            'Eliminar actividad',
            `¿Seguro que quieres eliminar "${actividad.title}"?`,
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Eliminar',
                    style: 'destructive',
                    onPress: async () => {
                        const ok = await onEliminar(actividad.id);
                        if (ok) onClose();
                        else Alert.alert('Error', 'No se pudo eliminar la actividad');
                    },
                },
            ]
        );
    };

    return (
        <Modal
            visible={visible}
            animationType="slide"
            transparent
            onRequestClose={onClose}
        >
            <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={onClose} />

            <View style={styles.sheet}>
                <View style={styles.handle} />

                <View style={styles.modalHeader}>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.modalTitulo}>{actividad.title}</Text>
                        <View style={[styles.statusBadge, { backgroundColor: status.bg }]}>
                            <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
                        </View>
                    </View>
                    <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                        <Ionicons name="close" size={22} color="#888" />
                    </TouchableOpacity>
                </View>

                <ScrollView showsVerticalScrollIndicator={false}>
                    {actividad.description ? (
                        <Text style={styles.descripcion}>{actividad.description}</Text>
                    ) : null}

                    <View style={styles.grid}>
                        <DetalleItem icon="time-outline" label="Hora" value={horaLabel(actividad.startDatetime)} />
                        <DetalleItem icon="hourglass-outline" label="Duración" value={duracionLabel(actividad.estimatedDuration)} />
                        <DetalleItem icon="grid-outline" label="Categoría" value={CATEGORIA_LABEL[actividad.category]} />
                        <DetalleItem
                            icon="flag-outline"
                            label="Prioridad"
                            value={prio.label}
                            valueColor={prio.color}
                        />
                        <DetalleItem icon="camera-outline" label="Verificación" value={VERIFICACION_LABEL[actividad.verificationMethod]} />
                        {actividad.xpEarned > 0 && (
                            <DetalleItem icon="star-outline" label="XP ganado" value={`+${actividad.xpEarned} XP`} valueColor="#1FA9A6" />
                        )}
                        {actividad.pomodoroConfig && (
                            <DetalleItem
                                icon="timer-outline"
                                label="Pomodoro"
                                value={`${actividad.pomodoroConfig.workMinutes}min trabajo · ${actividad.pomodoroConfig.cyclesBeforeLongBreak} ciclos`}
                            />
                        )}
                    </View>

                    <View style={styles.botones}>

                        {actividad.timerType !== 'none' && actividad.status !== 'completed' && (
                            <TouchableOpacity
                                style={styles.btnTimer}
                                onPress={() => { onClose(); onTimer(actividad); }}
                            >
                                <Ionicons name="timer-outline" size={16} color="#fff" />
                                <Text style={styles.btnTimerText}>Timer</Text>
                            </TouchableOpacity>
                        )}

                        {(() => {
                            const hoy = new Date();
                            const fechaActividad = new Date(actividad.startDatetime);

                            hoy.setHours(0, 0, 0, 0);
                            const soloFecha = new Date(fechaActividad);
                            soloFecha.setHours(0, 0, 0, 0);

                            const esHoy = soloFecha.getTime() === hoy.getTime();
                            const esFuturo = soloFecha.getTime() > hoy.getTime();
                            const esPasado = soloFecha.getTime() < hoy.getTime();

                            const puedeEditar =
                                esFuturo ||
                                (esHoy && actividad.status !== 'in_progress');

                            const razonBloqueo = esPasado
                                ? 'Ya pasó'
                                : actividad.status === 'in_progress'
                                    ? 'En curso'
                                    : '';

                            return puedeEditar ? (
                                <TouchableOpacity style={styles.btnEditar} onPress={() => { onClose(); onEditar(actividad); }}>
                                    <Ionicons name="pencil-outline" size={16} color="#1FA9A6" />
                                    <Text style={styles.btnEditarText}>Editar</Text>
                                </TouchableOpacity>
                            ) : (
                                <View style={[styles.btnEditar, { opacity: 0.4 }]}>
                                    <Ionicons name="pencil-outline" size={16} color="#1FA9A6" />
                                    <Text style={styles.btnEditarText}>{razonBloqueo}</Text>
                                </View>
                            );
                        })()}

                        <TouchableOpacity style={styles.btnEliminar} onPress={handleEliminar}>
                            <Ionicons name="trash-outline" size={16} color="#DC2626" />
                            <Text style={styles.btnEliminarText}>Eliminar</Text>
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            </View>
        </Modal>
    );
}

function DetalleItem({ icon, label, value, valueColor }: {
    icon: any; label: string; value: string; valueColor?: string;
}) {
    return (
        <View style={styles.detalleItem}>
            <Ionicons name={icon} size={15} color="#1FA9A6" />
            <Text style={styles.detalleLabel}>{label}</Text>
            <Text style={[styles.detalleValor, valueColor ? { color: valueColor } : {}]}>{value}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.4)',
    },
    sheet: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: '#fff',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 20,
        paddingBottom: 36,
        maxHeight: '75%',
    },
    handle: {
        width: 40,
        height: 4,
        borderRadius: 2,
        backgroundColor: '#ddd',
        alignSelf: 'center',
        marginBottom: 16,
    },
    modalHeader: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginBottom: 12,
        gap: 10,
    },
    modalTitulo: {
        fontSize: 18,
        fontWeight: '800',
        color: '#0D1B3E',
        marginBottom: 6,
    },
    statusBadge: {
        alignSelf: 'flex-start',
        borderRadius: 10,
        paddingHorizontal: 10,
        paddingVertical: 3,
    },
    statusText: {
        fontSize: 11,
        fontWeight: '700',
    },
    closeBtn: {
        padding: 4,
    },
    descripcion: {
        fontSize: 13,
        color: '#666',
        marginBottom: 16,
        lineHeight: 20,
    },
    grid: {
        backgroundColor: '#F8FFFE',
        borderRadius: 14,
        padding: 14,
        gap: 12,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: '#e0f5f5',
    },
    detalleItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    detalleLabel: {
        fontSize: 13,
        color: '#888',
        flex: 1,
    },
    detalleValor: {
        fontSize: 13,
        fontWeight: '600',
        color: '#333',
    },
    botones: {
        flexDirection: 'row',
        gap: 12,
    }, btnTimer: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        borderRadius: 10,
        paddingVertical: 12,
        backgroundColor: '#1FA9A6',
    },
    btnTimerText: {
        color: '#fff',
        fontWeight: '700',
        fontSize: 14,
    },
    btnEditar: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        borderWidth: 1.5,
        borderColor: '#1FA9A6',
        borderRadius: 10,
        paddingVertical: 12,
        backgroundColor: '#fff',
    },
    btnEditarText: {
        color: '#1FA9A6',
        fontWeight: '700',
        fontSize: 14,
    },
    btnEliminar: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        borderWidth: 1.5,
        borderColor: '#DC2626',
        borderRadius: 10,
        paddingVertical: 12,
        backgroundColor: '#fff',
    },
    btnEliminarText: {
        color: '#DC2626',
        fontWeight: '700',
        fontSize: 14,
    },
});