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
import { CATEGORIA_LABEL, VERIFICACION_LABEL } from './constants/actividades.cons';

// ─── helpers ──────────────────────────────────────────────────────────────────
const MESES = [
    'ene', 'feb', 'mar', 'abr', 'may', 'jun',
    'jul', 'ago', 'sep', 'oct', 'nov', 'dic',
];

const formatFecha = (iso: string) => {
    const d = new Date(iso);
    return `${d.getDate()} ${MESES[d.getMonth()]} · ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

const duracionLabel = (minutos: number) => {
    if (minutos < 60) return `${minutos}min`;
    const h = Math.floor(minutos / 60);
    const m = minutos % 60;
    return m === 0 ? `${h}h` : `${h}h ${m}min`;
};

const PRIORITY_CARD: Record<string, {
    bg: string; border: string; title: string;
    meta: string; dot: string; badgeBg: string; badgeText: string;
}> = {
    high: {
        bg: '#FFF5F5', border: '#EF4444', title: '#B91C1C',
        meta: '#DC2626', dot: '#EF4444', badgeBg: '#FEE2E2', badgeText: '#B91C1C',
    },
    medium: {
        bg: '#FFFBEB', border: '#F59E0B', title: '#B45309',
        meta: '#D97706', dot: '#F59E0B', badgeBg: '#FEF3C7', badgeText: '#92400E',
    },
    low: {
        bg: '#F0FDF4', border: '#22C55E', title: '#15803D',
        meta: '#16A34A', dot: '#22C55E', badgeBg: '#DCFCE7', badgeText: '#15803D',
    },
};

// ─── Modal reprogramar ────────────────────────────────────────────────────────
interface ReprogramarModalProps {
    actividad: Actividad;
    visible: boolean;
    onClose: () => void;
    onConfirm: (id: string, isoUtc: string) => Promise<void>;
    obtenerSugerencia: (id: string) => Promise<string | null>;
}

// Helpers de fecha/hora extraídos para reducir complejidad cognitiva del componente
function aplicarFecha(base: Date, seleccionada: Date): Date {
    const nueva = new Date(seleccionada);
    nueva.setHours(base.getHours(), base.getMinutes(), 0, 0);
    return nueva;
}

function aplicarHora(base: Date, seleccionada: Date): Date {
    const nueva = new Date(base);
    nueva.setHours(seleccionada.getHours(), seleccionada.getMinutes(), 0, 0);
    return nueva;
}

function ReprogramarModal({ actividad, visible, onClose, onConfirm, obtenerSugerencia }: ReprogramarModalProps) {
    const [sugerida, setSugerida] = useState<Date | null>(null);
    const [manual, setManual] = useState<Date>(new Date());
    const [modoManual, setModoManual] = useState(false);
    const [cargandoSugerencia, setCargandoSugerencia] = useState(false);
    const [guardando, setGuardando] = useState(false);
    const [mostrarFecha, setMostrarFecha] = useState(false);
    const [mostrarHora, setMostrarHora] = useState(false);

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

    const handleCambioFecha = (_event: any, selectedDate?: Date) => {
        setMostrarFecha(false);
        if (selectedDate) setManual(aplicarFecha(manual, selectedDate));
    };

    const handleCambioHora = (_event: any, selectedDate?: Date) => {
        setMostrarHora(false);
        if (selectedDate) setManual(aplicarHora(manual, selectedDate));
    };

    const handleConfirm = async () => {
        const fecha = modoManual ? manual : sugerida;
        if (!fecha) return;
        setGuardando(true);
        await onConfirm(actividad.id, fecha.toISOString());
        setGuardando(false);
        onClose();
    };

    return (
        <>
            {/* Pickers FUERA del Modal para evitar el crash de Android */}
            {mostrarFecha && (
                <DateTimePicker
                    value={manual}
                    mode="date"
                    display="default"
                    minimumDate={new Date()}
                    onChange={handleCambioFecha}
                />
            )}
            {mostrarHora && (
                <DateTimePicker
                    value={manual}
                    mode="time"
                    display="default"
                    is24Hour={false}
                    onChange={handleCambioHora}
                />
            )}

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

                                <TouchableOpacity
                                    style={[mStyles.opcion, modoManual && mStyles.opcionActiva]}
                                    onPress={() => setModoManual(true)}
                                >
                                    <Ionicons
                                        name={modoManual ? 'radio-button-on' : 'radio-button-off'}
                                        size={20}
                                        color={modoManual ? '#1FA9A6' : '#aaa'}
                                    />
                                    <View style={{ flex: 1 }}>
                                        <Text style={mStyles.opcionLabel}>Elegir fecha manualmente</Text>
                                        <Text style={mStyles.opcionValor}>
                                            {formatFecha(manual.toISOString())}
                                        </Text>
                                    </View>
                                    {modoManual && (
                                        <View style={{ flexDirection: 'row', gap: 8 }}>
                                            <TouchableOpacity onPress={() => setMostrarFecha(true)}>
                                                <Ionicons name="calendar-outline" size={20} color="#1FA9A6" />
                                            </TouchableOpacity>
                                            <TouchableOpacity onPress={() => setMostrarHora(true)}>
                                                <Ionicons name="time-outline" size={20} color="#1FA9A6" />
                                            </TouchableOpacity>
                                        </View>
                                    )}
                                </TouchableOpacity>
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
        </>
    );
}

// ─── Tarjeta estilo Home ──────────────────────────────────────────────────────
interface TarjetaProps {
    actividad: Actividad;
    onReprogramar: () => void;
    onPosponer: () => void;
    onEliminar: () => void;
    onEditar: () => void;
}

function TarjetaAtrasada({ actividad, onReprogramar, onPosponer, onEliminar, onEditar }: TarjetaProps) {
    const pospuesta = actividad.status === 'overdue_postponed';
    const pal = PRIORITY_CARD[actividad.priority] ?? PRIORITY_CARD.low;

    return (
        <View style={[
            tarjStyles.card,
            { backgroundColor: pal.bg, borderColor: pal.border },
            pospuesta && tarjStyles.cardPospuesta,
        ]}>
            {/* Top: título + badge estado */}
            <View style={tarjStyles.cardTop}>
                <Text style={[tarjStyles.titulo, { color: pal.title }]} numberOfLines={2}>
                    {actividad.title}
                </Text>
                <View style={[tarjStyles.badge, { backgroundColor: pospuesta ? '#F3F4F6' : '#FEE2E2' }]}>
                    <Text style={[tarjStyles.badgeText, { color: pospuesta ? '#6B7280' : '#DC2626' }]}>
                        {pospuesta ? 'Pospuesta' : 'Atrasada'}
                    </Text>
                </View>
            </View>

            {/* Meta row: duración · categoría */}
            <View style={tarjStyles.metaRow}>
                <Text style={[tarjStyles.metaText, { color: pal.meta }]}>
                    {duracionLabel(actividad.estimatedDuration)}
                </Text>
                <View style={[tarjStyles.dot, { backgroundColor: pal.dot }]} />
                <Text style={[tarjStyles.metaText, { color: pal.meta }]}>
                    {CATEGORIA_LABEL[actividad.category] ?? actividad.category}
                </Text>
                <View style={[tarjStyles.dot, { backgroundColor: pal.dot }]} />
                <Ionicons name="time-outline" size={12} color={pal.meta} />
                <Text style={[tarjStyles.metaText, { color: pal.meta }]}>
                    {formatFecha(actividad.startDatetime)}
                </Text>
            </View>

            <View style={tarjStyles.accionesRow}>
                <TouchableOpacity style={[tarjStyles.btnPrimary, { backgroundColor: pal.border }]} onPress={onReprogramar}>
                    <Ionicons name="calendar-outline" size={13} color="#fff" />
                    <Text style={tarjStyles.btnPrimaryText}>Reprogramar</Text>
                </TouchableOpacity>

                {/* Pospuesta: mostrar botón Editar en lugar de Posponer */}
                {pospuesta ? (
                    <TouchableOpacity style={tarjStyles.btnSecondary} onPress={onEditar}>
                        <Ionicons name="create-outline" size={13} color="#555" />
                        <Text style={tarjStyles.btnSecondaryText}>Editar</Text>
                    </TouchableOpacity>
                ) : (
                    <TouchableOpacity style={tarjStyles.btnSecondary} onPress={onPosponer}>
                        <Ionicons name="pause-circle-outline" size={13} color="#555" />
                        <Text style={tarjStyles.btnSecondaryText}>Posponer</Text>
                    </TouchableOpacity>
                )}

                <TouchableOpacity style={tarjStyles.btnDanger} onPress={onEliminar}>
                    <Ionicons name="trash-outline" size={13} color="#DC2626" />
                </TouchableOpacity>
            </View>
        </View>
    );
}

// ─── Pantalla principal (usable como Tab o como Stack screen) ─────────────────
interface Props {
    navigation: any;
    // Cuando viene del Tab, no tiene botón back
    esTab?: boolean;
}

export default function ActividadesAtrasadasScreen({ navigation, route }: any) {
    const esTab = route?.params?.esTab ?? false;
    const insets = useSafeAreaInsets();
    const {
        actividades, total, loading, error,
        fetchAtrasadas, obtenerSugerencia, reprogramar, posponer, eliminar,
    } = useAtrasadas();

    const [modalActividad, setModalActividad] = useState<Actividad | null>(null);

    useEffect(() => {
        fetchAtrasadas();
    }, []);

    // Refrescar al volver a este tab/screen
    useEffect(() => {
        const unsubscribe = navigation.addListener('focus', () => {
            fetchAtrasadas();
        });
        return unsubscribe;
    }, [navigation]);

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

    const handleEditar = useCallback((actividad: Actividad) => {
        navigation.navigate('EditarActividad', { actividad });
    }, [navigation]);

    return (
        <View style={s.container}>
            {/* Header */}
            <View style={[s.header, { paddingTop: insets.top + 8 }]}>
                {!esTab && (
                    <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBtn}>
                        <Ionicons name="chevron-back" size={24} color="#0D1B3E" />
                    </TouchableOpacity>
                )}
                <View style={{ flex: 1 }}>
                    <Text style={s.headerTitle}>
                        <Text style={{ color: '#0D1B3E' }}>Mis </Text><Text style={{ color: '#1FA9A6' }}>Atrasadas</Text>
                    </Text>
                    {!loading && (
                        <Text style={s.headerSub}>
                            {total === 0 ? 'Todo al día ' : `${total} pendiente${total !== 1 ? 's' : ''} de gestión`}
                        </Text>
                    )}
                </View>
            </View>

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
                    contentContainerStyle={{ padding: 16, paddingBottom: 100, gap: 12 }}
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
                            onEditar={() => handleEditar(item)}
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


const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F0FAFA' },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        paddingHorizontal: 20,
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: '#E5E7EB',
        gap: 8,
    },
    backBtn: { padding: 4 },
    headerTitle: { fontSize: 32, fontWeight: '900', color: '#0D1B3E' },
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
        borderRadius: 14,
        borderWidth: 1.5,
        padding: 14,
        marginBottom: 0,
        shadowColor: '#0D4F5C',
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 2,
    },
    cardPospuesta: { opacity: 0.82 },
    cardTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 6,
        gap: 8,
    },
    titulo: {
        flex: 1,
        fontSize: 15,
        fontWeight: '700',
    },
    badge: {
        borderRadius: 10,
        paddingHorizontal: 8,
        paddingVertical: 3,
    },
    badgeText: { fontSize: 11, fontWeight: '700' },
    metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 4,
        marginBottom: 12,
    },
    metaText: { fontSize: 12 },
    dot: { width: 4, height: 4, borderRadius: 2 },
    accionesRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
    btnPrimary: {
        flexDirection: 'row', alignItems: 'center', gap: 4,
        borderRadius: 8, paddingHorizontal: 12, paddingVertical: 7,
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