import React, { useEffect, useState, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
    Modal,
    Platform,
    RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useAtrasadas } from '../../screens/actividad/useAtrasadas';
import { Actividad } from '../../types/actividades.types';

// ─── helpers ──────────────────────────────────────────────────────────────────
const MESES = [
    'ene', 'feb', 'mar', 'abr', 'may', 'jun',
    'jul', 'ago', 'sep', 'oct', 'nov', 'dic',
];

const formatFecha = (iso: string) => {
    const d = new Date(iso);
    return `${d.getDate()} ${MESES[d.getMonth()]} · ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

const PRIORITY_LABEL: Record<string, string> = {
    high: 'Alta', medium: 'Media', low: 'Baja',
};
const PRIORITY_COLOR: Record<string, string> = {
    high: '#EF4444', medium: '#F59E0B', low: '#22C55E',
};

// ─── Modal reprogramar ────────────────────────────────────────────────────────
interface ReprogramarModalProps {
    actividad: Actividad;
    visible: boolean;
    onClose: () => void;
    onConfirm: (id: string, isoUtc: string) => Promise<void>;
    obtenerSugerencia: (id: string) => Promise<string | null>;
}

function ReprogramarModal({ actividad, visible, onClose, onConfirm, obtenerSugerencia }: ReprogramarModalProps) {
    const [sugerida, setSugerida] = useState<Date | null>(null);
    const [manual, setManual] = useState<Date>(new Date());
    const [modoManual, setModoManual] = useState(false);
    const [cargandoSugerencia, setCargandoSugerencia] = useState(false);
    const [guardando, setGuardando] = useState(false);
    const [showPicker, setShowPicker] = useState(false);

    useEffect(() => {
        if (!visible) return;
        setModoManual(false);
        setSugerida(null);
        setCargandoSugerencia(true);
        obtenerSugerencia(actividad.id).then(iso => {
            if (iso) setSugerida(new Date(iso));
            setCargandoSugerencia(false);
        });
    }, [visible, actividad.id]);

    const handleConfirm = async () => {
        const fecha = modoManual ? manual : sugerida;
        if (!fecha) return;
        setGuardando(true);
        await onConfirm(actividad.id, fecha.toISOString());
        setGuardando(false);
        onClose();
    };

    return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
            <View style={mStyles.overlay}>
                <View style={mStyles.sheet}>
                    <View style={mStyles.handle} />
                    <Text style={mStyles.titulo}>Reprogramar actividad</Text>
                    <Text style={mStyles.subtitulo} numberOfLines={1}>{actividad.title}</Text>

                    {cargandoSugerencia ? (
                        <View style={mStyles.loadingRow}>
                            <ActivityIndicator color="#1FA9A6" />
                            <Text style={mStyles.loadingText}>Buscando hueco disponible…</Text>
                        </View>
                    ) : (
                        <>
                            {/* Opción 1: sugerencia */}
                            <TouchableOpacity
                                style={[mStyles.opcion, !modoManual && mStyles.opcionActiva]}
                                onPress={() => setModoManual(false)}
                                disabled={!sugerida}
                            >
                                <Ionicons
                                    name={!modoManual ? 'radio-button-on' : 'radio-button-off'}
                                    size={20}
                                    color={!modoManual ? '#1FA9A6' : '#aaa'}
                                />
                                <View style={{ flex: 1 }}>
                                    <Text style={mStyles.opcionLabel}>Usar sugerencia del sistema</Text>
                                    <Text style={mStyles.opcionValor}>
                                        {sugerida ? formatFecha(sugerida.toISOString()) : 'Sin sugerencia disponible'}
                                    </Text>
                                </View>
                            </TouchableOpacity>

                            {/* Opción 2: manual */}
                            <TouchableOpacity
                                style={[mStyles.opcion, modoManual && mStyles.opcionActiva]}
                                onPress={() => { setModoManual(true); setShowPicker(true); }}
                            >
                                <Ionicons
                                    name={modoManual ? 'radio-button-on' : 'radio-button-off'}
                                    size={20}
                                    color={modoManual ? '#1FA9A6' : '#aaa'}
                                />
                                <View style={{ flex: 1 }}>
                                    <Text style={mStyles.opcionLabel}>Elegir fecha manualmente</Text>
                                    <Text style={mStyles.opcionValor}>
                                        {modoManual ? formatFecha(manual.toISOString()) : 'Toca para seleccionar'}
                                    </Text>
                                </View>
                                {modoManual && (
                                    <TouchableOpacity onPress={() => setShowPicker(true)}>
                                        <Ionicons name="create-outline" size={18} color="#1FA9A6" />
                                    </TouchableOpacity>
                                )}
                            </TouchableOpacity>

                            {showPicker && (
                                <DateTimePicker
                                    value={manual}
                                    mode="datetime"
                                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                                    minimumDate={new Date()}
                                    onChange={(_, date) => {
                                        setShowPicker(Platform.OS === 'ios');
                                        if (date) setManual(date);
                                    }}
                                />
                            )}
                        </>
                    )}

                    <View style={mStyles.botonesRow}>
                        <TouchableOpacity style={mStyles.btnCancelar} onPress={onClose} disabled={guardando}>
                            <Text style={mStyles.btnCancelarText}>Cancelar</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[mStyles.btnConfirmar, (guardando || (!sugerida && !modoManual)) && { opacity: 0.5 }]}
                            onPress={handleConfirm}
                            disabled={guardando || (!sugerida && !modoManual)}
                        >
                            {guardando
                                ? <ActivityIndicator color="#fff" size="small" />
                                : <Text style={mStyles.btnConfirmarText}>Confirmar</Text>
                            }
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

// ─── Tarjeta de actividad atrasada ────────────────────────────────────────────
interface TarjetaProps {
    actividad: Actividad;
    onReprogramar: () => void;
    onPosponer: () => void;
    onEliminar: () => void;
}

function TarjetaAtrasada({ actividad, onReprogramar, onPosponer, onEliminar }: TarjetaProps) {
    const pospuesta = actividad.status === 'overdue_postponed';
    const prioColor = PRIORITY_COLOR[actividad.priority] ?? '#aaa';

    return (
        <View style={[tarjStyles.card, pospuesta && tarjStyles.cardPospuesta]}>
            {/* Franja izquierda por prioridad */}
            <View style={[tarjStyles.franja, { backgroundColor: prioColor }]} />

            <View style={{ flex: 1, paddingLeft: 12 }}>
                {/* Estado badge */}
                <View style={tarjStyles.badgeRow}>
                    <View style={[tarjStyles.badge, pospuesta ? tarjStyles.badgePospuesta : tarjStyles.badgeOverdue]}>
                        <Text style={[tarjStyles.badgeText, pospuesta ? tarjStyles.badgePospuestaText : tarjStyles.badgeOverdueText]}>
                            {pospuesta ? 'Pospuesta' : 'Atrasada'}
                        </Text>
                    </View>
                    <View style={[tarjStyles.badge, { backgroundColor: '#F3F4F6' }]}>
                        <Text style={[tarjStyles.badgeText, { color: prioColor }]}>
                            {PRIORITY_LABEL[actividad.priority]}
                        </Text>
                    </View>
                </View>

                {/* Título */}
                <Text style={tarjStyles.titulo} numberOfLines={2}>{actividad.title}</Text>

                {/* Fecha original */}
                <View style={tarjStyles.fechaRow}>
                    <Ionicons name="time-outline" size={13} color="#888" />
                    <Text style={tarjStyles.fechaText}>
                        Fue: {formatFecha(actividad.startDatetime)} · {actividad.estimatedDuration} min
                    </Text>
                </View>

                {/* Acciones */}
                <View style={tarjStyles.accionesRow}>
                    <TouchableOpacity style={tarjStyles.btnPrimary} onPress={onReprogramar}>
                        <Ionicons name="calendar-outline" size={14} color="#fff" />
                        <Text style={tarjStyles.btnPrimaryText}>Reprogramar</Text>
                    </TouchableOpacity>
                    {!pospuesta && (
                        <TouchableOpacity style={tarjStyles.btnSecondary} onPress={onPosponer}>
                            <Ionicons name="pause-circle-outline" size={14} color="#555" />
                            <Text style={tarjStyles.btnSecondaryText}>Posponer</Text>
                        </TouchableOpacity>
                    )}
                    <TouchableOpacity style={tarjStyles.btnDanger} onPress={onEliminar}>
                        <Ionicons name="trash-outline" size={14} color="#DC2626" />
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );
}

// ─── Pantalla principal ───────────────────────────────────────────────────────
export default function ActividadesAtrasadasScreen({ navigation }: any) {
    const insets = useSafeAreaInsets();
    const {
        actividades, total, loading, error,
        fetchAtrasadas, obtenerSugerencia, reprogramar, posponer, eliminar,
    } = useAtrasadas();

    const [modalActividad, setModalActividad] = useState<Actividad | null>(null);

    useEffect(() => {
        fetchAtrasadas();
    }, []);

    const handleReprogramar = useCallback(async (id: string, isoUtc: string) => {
        const ok = await reprogramar(id, isoUtc);
        if (!ok) Alert.alert('Error', 'No se pudo reprogramar la actividad. Inténtalo de nuevo.');
    }, [reprogramar]);

    const handlePosponer = useCallback(async (id: string) => {
        const ok = await posponer(id);
        if (!ok) Alert.alert('Error', 'No se pudo posponer la actividad.');
    }, [posponer]);

    const handleEliminar = useCallback((id: string, titulo: string) => {
        Alert.alert(
            'Eliminar actividad',
            `¿Seguro que quieres eliminar "${titulo}"? Esta acción no se puede deshacer.`,
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Eliminar', style: 'destructive',
                    onPress: async () => {
                        const ok = await eliminar(id);
                        if (!ok) Alert.alert('Error', 'No se pudo eliminar la actividad.');
                    },
                },
            ]
        );
    }, [eliminar]);

    return (
        <View style={[s.container, { paddingTop: insets.top }]}>
            {/* Header */}
            <View style={s.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBtn}>
                    <Ionicons name="chevron-back" size={24} color="#0D1B3E" />
                </TouchableOpacity>
                <View style={{ flex: 1 }}>
                    <Text style={s.headerTitle}>Actividades atrasadas</Text>
                    {!loading && (
                        <Text style={s.headerSub}>
                            {total === 0 ? 'Todo al día 🎉' : `${total} pendiente${total !== 1 ? 's' : ''} de gestión`}
                        </Text>
                    )}
                </View>
            </View>

            {/* Contenido */}
            {loading && actividades.length === 0 ? (
                <View style={s.centered}>
                    <ActivityIndicator color="#1FA9A6" size="large" />
                </View>
            ) : error ? (
                <View style={s.centered}>
                    <Ionicons name="alert-circle-outline" size={40} color="#EF4444" />
                    <Text style={s.errorText}>{error}</Text>
                    <TouchableOpacity style={s.retryBtn} onPress={() => fetchAtrasadas()}>
                        <Text style={s.retryText}>Reintentar</Text>
                    </TouchableOpacity>
                </View>
            ) : actividades.length === 0 ? (
                <View style={s.centered}>
                    <Ionicons name="checkmark-circle-outline" size={56} color="#22C55E" />
                    <Text style={s.emptyTitle}>¡Sin atrasos!</Text>
                    <Text style={s.emptySubtitle}>Todas tus actividades están al día.</Text>
                </View>
            ) : (
                <FlatList
                    data={actividades}
                    keyExtractor={item => item.id}
                    contentContainerStyle={{ padding: 16, gap: 12 }}
                    refreshControl={
                        <RefreshControl
                            refreshing={loading}
                            onRefresh={() => fetchAtrasadas()}
                            tintColor="#1FA9A6"
                        />
                    }
                    renderItem={({ item }) => (
                        <TarjetaAtrasada
                            actividad={item}
                            onReprogramar={() => setModalActividad(item)}
                            onPosponer={() => handlePosponer(item.id)}
                            onEliminar={() => handleEliminar(item.id, item.title)}
                        />
                    )}
                />
            )}

            {/* Modal reprogramar */}
            {modalActividad && (
                <ReprogramarModal
                    actividad={modalActividad}
                    visible={!!modalActividad}
                    onClose={() => setModalActividad(null)}
                    onConfirm={handleReprogramar}
                    obtenerSugerencia={obtenerSugerencia}
                />
            )}
        </View>
    );
}

// ─── Estilos ──────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F0FAFA' },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: '#E5E7EB',
        gap: 8,
    },
    backBtn: { padding: 4 },
    headerTitle: { fontSize: 18, fontWeight: '700', color: '#0D1B3E' },
    headerSub: { fontSize: 13, color: '#888', marginTop: 2 },
    centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 32 },
    errorText: { fontSize: 14, color: '#EF4444', textAlign: 'center' },
    retryBtn: {
        borderWidth: 1.5, borderColor: '#1FA9A6', borderRadius: 8,
        paddingHorizontal: 20, paddingVertical: 8, marginTop: 4,
    },
    retryText: { color: '#1FA9A6', fontWeight: '600' },
    emptyTitle: { fontSize: 18, fontWeight: '700', color: '#0D1B3E' },
    emptySubtitle: { fontSize: 14, color: '#888', textAlign: 'center' },
});

const tarjStyles = StyleSheet.create({
    card: {
        flexDirection: 'row',
        backgroundColor: '#fff',
        borderRadius: 14,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 2,
        borderWidth: 1,
        borderColor: '#FEE2E2',
    },
    cardPospuesta: { borderColor: '#E5E7EB', opacity: 0.85 },
    franja: { width: 4 },
    badgeRow: { flexDirection: 'row', gap: 6, marginBottom: 6, marginTop: 12, flexWrap: 'wrap' },
    badge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
    badgeOverdue: { backgroundColor: '#FEE2E2' },
    badgePospuesta: { backgroundColor: '#F3F4F6' },
    badgeText: { fontSize: 11, fontWeight: '700' },
    badgeOverdueText: { color: '#DC2626' },
    badgePospuestaText: { color: '#6B7280' },
    titulo: { fontSize: 15, fontWeight: '700', color: '#0D1B3E', marginBottom: 6 },
    fechaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 12 },
    fechaText: { fontSize: 12, color: '#888' },
    accionesRow: { flexDirection: 'row', gap: 8, alignItems: 'center', marginBottom: 12 },
    btnPrimary: {
        flexDirection: 'row', alignItems: 'center', gap: 4,
        backgroundColor: '#1FA9A6', borderRadius: 8,
        paddingHorizontal: 12, paddingVertical: 7,
    },
    btnPrimaryText: { color: '#fff', fontSize: 12, fontWeight: '700' },
    btnSecondary: {
        flexDirection: 'row', alignItems: 'center', gap: 4,
        backgroundColor: '#F3F4F6', borderRadius: 8,
        paddingHorizontal: 12, paddingVertical: 7,
    },
    btnSecondaryText: { color: '#555', fontSize: 12, fontWeight: '600' },
    btnDanger: {
        backgroundColor: '#FEE2E2', borderRadius: 8,
        padding: 7, alignItems: 'center', justifyContent: 'center',
    },
});

const mStyles = StyleSheet.create({
    overlay: {
        flex: 1, backgroundColor: 'rgba(0,0,0,0.4)',
        justifyContent: 'flex-end',
    },
    sheet: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 20, borderTopRightRadius: 20,
        padding: 24, gap: 16,
    },
    handle: {
        width: 40, height: 4, borderRadius: 2,
        backgroundColor: '#E5E7EB', alignSelf: 'center', marginBottom: 4,
    },
    titulo: { fontSize: 18, fontWeight: '700', color: '#0D1B3E' },
    subtitulo: { fontSize: 14, color: '#888' },
    loadingRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 8 },
    loadingText: { color: '#888', fontSize: 14 },
    opcion: {
        flexDirection: 'row', alignItems: 'center', gap: 12,
        padding: 14, borderRadius: 12,
        borderWidth: 1.5, borderColor: '#E5E7EB',
    },
    opcionActiva: { borderColor: '#1FA9A6', backgroundColor: '#F0FAFA' },
    opcionLabel: { fontSize: 14, fontWeight: '600', color: '#0D1B3E', marginBottom: 2 },
    opcionValor: { fontSize: 13, color: '#888' },
    botonesRow: { flexDirection: 'row', gap: 12, marginTop: 8 },
    btnCancelar: {
        flex: 1, borderRadius: 12, borderWidth: 1.5,
        borderColor: '#E5E7EB', paddingVertical: 14,
        alignItems: 'center',
    },
    btnCancelarText: { color: '#555', fontWeight: '700', fontSize: 15 },
    btnConfirmar: {
        flex: 1, borderRadius: 12, backgroundColor: '#1FA9A6',
        paddingVertical: 14, alignItems: 'center',
    },
    btnConfirmarText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
