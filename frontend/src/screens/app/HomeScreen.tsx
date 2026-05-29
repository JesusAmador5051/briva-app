import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, RefreshControl } from 'react-native';

import { useState, useMemo, useEffect } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';


import { useActividades } from './useActividades';
import { Actividad } from '../../types/actividades.types';
import ActividadModal from './ActividadModal';
import { CATEGORIA_LABEL, STATUS_CONFIG, VERIFICACION_LABEL, PRIORITY_CONFIG } from '../actividad/constants/actividades.cons';
import { getAtrasadas } from '../../api/actividades';
import { completarSinVerificacionFn } from '../../api/verification.api';

const DIAS_CORTO = ['DOM', 'LUN', 'MAR', 'MIE', 'JUE', 'VIE', 'SAB'];
const MESES = [
    'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];
const DIAS_LARGO = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const getSemana = (base: Date): Date[] => {
    return [-2, -1, 0, 1, 2].map((offset) => {
        const d = new Date(base);
        d.setDate(base.getDate() + offset);
        return d;
    });
};

const mismoDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

const horaLabel = (isoString: string): string => {
    const d = new Date(isoString);
    const h = d.getHours();
    const m = d.getMinutes();
    return m === 0 ? `${h}:00` : `${h}:${String(m).padStart(2, '0')}`;
};

const duracionLabel = (minutos: number): string => {
    if (minutos < 60) return `${minutos}min`;
    const h = Math.floor(minutos / 60);
    const m = minutos % 60;
    return m === 0 ? `${h}h` : `${h}h ${m}min`;
};

const PRIORITY_CARD: Record<string, {
    bg: string;
    border: string;
    title: string;
    meta: string;
    dot: string;
    badgeBg: string;
    badgeText: string;
}> = {
    high: {
        bg: '#FFF5F5',
        border: '#EF4444',
        title: '#B91C1C',
        meta: '#DC2626',
        dot: '#EF4444',
        badgeBg: '#FEE2E2',
        badgeText: '#B91C1C',
    },
    medium: {
        bg: '#FFFBEB',
        border: '#F59E0B',
        title: '#B45309',
        meta: '#D97706',
        dot: '#F59E0B',
        badgeBg: '#FEF3C7',
        badgeText: '#92400E',
    },
    low: {
        bg: '#F0FDF4',
        border: '#22C55E',
        title: '#15803D',
        meta: '#16A34A',
        dot: '#22C55E',
        badgeBg: '#DCFCE7',
        badgeText: '#15803D',
    },
};

function StatusBadge({ status, priority }: { status: Actividad['status']; priority: string }) {
    const cfg = STATUS_CONFIG[status];
    const pal = PRIORITY_CARD[priority] ?? PRIORITY_CARD.low;
    return (
        <View style={[styles.badge, { backgroundColor: pal.badgeBg }]}>
            <Text style={[styles.badgeText, { color: pal.badgeText }]}>
                {cfg?.label || 'No completada'}
            </Text>
        </View>
    );
}


function ActividadCard({
    actividad,
    onPress,
    onLongPress,
    expanded,
    onCompletar,
}: {
    actividad: Actividad;
    onPress: () => void;
    onLongPress: () => void;
    expanded: boolean;
    onCompletar: () => void;
}) {
    const prio = PRIORITY_CONFIG[actividad.priority];
    const pal = PRIORITY_CARD[actividad.priority] ?? PRIORITY_CARD.low;

    return (
        <TouchableOpacity
            style={[
                styles.card,
                { backgroundColor: pal.bg, borderColor: pal.border },
                expanded && styles.cardExpanded,
            ]}
            onPress={onPress}
            onLongPress={onLongPress}
            activeOpacity={0.85}
        >
            <View style={styles.cardTop}>
                <Text style={[styles.cardTitle, { color: pal.title }]} numberOfLines={expanded ? undefined : 1}>
                    {actividad.title}
                </Text>
                <StatusBadge status={actividad.status} priority={actividad.priority} />
            </View>

            <View style={styles.metaRow}>
                <Text style={[styles.metaText, { color: pal.meta }]}>
                    {duracionLabel(actividad.estimatedDuration)}
                </Text>
                <View style={[styles.dot, { backgroundColor: pal.dot }]} />
                <Text style={[styles.metaText, { color: pal.meta }]}>
                    {CATEGORIA_LABEL[actividad.category]}
                </Text>
                {actividad.verificationMethod !== 'none' && (
                    <>
                        <View style={[styles.dot, { backgroundColor: pal.dot }]} />
                        <Text style={[styles.metaText, { color: pal.meta }]}>
                            {VERIFICACION_LABEL[actividad.verificationMethod]}
                        </Text>
                    </>
                )}
            </View>

            {expanded && (
                <View style={[styles.expandido, { borderTopColor: pal.border + '33' }]}>
                    <View style={styles.expandidoFila}>
                        <View style={styles.expandidoCol}>
                            <Text style={styles.expandidoLabel}>Prioridad</Text>
                            <Text style={styles.expandidoLabel}>Verificación</Text>
                            {actividad.xpEarned > 0 && (
                                <Text style={styles.expandidoLabel}>XP</Text>
                            )}
                        </View>
                        <View style={styles.expandidoCol}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                <Ionicons name="flag" size={12} color={pal.border} />
                                <Text style={[styles.expandidoValor, { color: pal.title }]}>
                                    {prio.label}
                                </Text>
                            </View>
                            <Text style={styles.expandidoValor}>
                                {VERIFICACION_LABEL[actividad.verificationMethod]}
                            </Text>
                            {actividad.xpEarned > 0 && (
                                <Text style={[styles.expandidoValor, { color: pal.title }]}>
                                    +{actividad.xpEarned} XP
                                </Text>
                            )}
                        </View>
                    </View>

                    {(actividad.status === 'pending' || actividad.status === 'in_progress' || actividad.status === 'overdue') && (
                        <TouchableOpacity
                            style={[styles.btnCompletar, { backgroundColor: pal.border }]}
                            onPress={onCompletar}
                        >
                            <Text style={styles.btnCompletarText}>
                                {actividad.status === 'pending' ? 'Iniciar / Completar' : 'Completar'}
                            </Text>
                        </TouchableOpacity>
                    )}
                </View>
            )}
        </TouchableOpacity>
    );
}

export default function HomeScreen({ navigation, route }: any) {

    const insets = useSafeAreaInsets();


    const [modalActividad, setModalActividad] = useState<Actividad | null>(null);
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [expandedId, setExpandedId] = useState<string | null>(null);

    const hoy = useMemo(() => new Date(), []);
    const semana = useMemo(() => getSemana(hoy), []);


    const fechaLarga = `${capitalize(DIAS_LARGO[selectedDate.getDay()])} ${selectedDate.getDate()} de ${MESES[selectedDate.getMonth()]}`;

    const { actividades, loading, refreshing, error, refetch, eliminarActividad, actualizarActividad } = useActividades(selectedDate);


    const handleToggleCard = (id: string) => {
        setExpandedId((prev) => (prev === id ? null : id));
    };



    useEffect(() => {
        const actividadActualizada = route?.params?.actividadActualizada;
        if (actividadActualizada) {
            actualizarActividad(actividadActualizada);
            navigation.setParams({ actividadActualizada: undefined });
        }
    }, [route?.params?.actividadActualizada]);

    const [totalAtrasadas, setTotalAtrasadas] = useState(0);

    useEffect(() => {
        const cargarBadge = async () => {
            try {
                const res = await getAtrasadas({ page: 1, limit: 1 });
                setTotalAtrasadas(res.total);
            } catch { /* silencioso */ }
        };
        cargarBadge();
        const unsubscribe = navigation.addListener('focus', cargarBadge);
        return unsubscribe;
    }, [navigation]);

    // Refetch cada vez que el Home recibe foco (volver de editar, cambiar tab, etc.)
    useEffect(() => {
        const unsubscribe = navigation.addListener('focus', () => {
            refetch();
        });
        return unsubscribe;
    }, [navigation, refetch]); 

    const irAAtrasadas = () => {
        // Navegar al tab de Atrasadas (ya no es un stack screen del Home)
        navigation.navigate('Atrasadas');
    };

    return (
        <View style={{ flex: 1, backgroundColor: '#E8FFFF' }}>

            {/* ── Header ── */}
            <View style={{ paddingTop: insets.top, backgroundColor: '#fff' }}>
                {/* Título + badge atrasadas */}
                <View style={styles.tituloRow}>
                    <Text style={styles.headerTitle}>
                        Mi <Text style={{ color: '#1FA9A6' }}>Agenda</Text>
                    </Text>
                    {totalAtrasadas > 0 && (
                        <TouchableOpacity
                            style={styles.atrasadasBadgeBtn}
                            onPress={irAAtrasadas}
                            activeOpacity={0.75}
                        >
                            <Ionicons name="alert-circle" size={15} color="#fff" />
                            <Text style={styles.atrasadasBadgeText}>{totalAtrasadas}</Text>
                        </TouchableOpacity>
                    )}
                </View>
                <Text style={styles.headerSub}>{fechaLarga}</Text>

                {/* Barra teal con nombres de días */}
                <View style={styles.diasNombreBar}>
                    {semana.map((dia, i) => {
                        const isSelected = mismoDay(dia, selectedDate);
                        return (
                            <TouchableOpacity
                                key={i}
                                style={styles.diaNombreBtn}
                                onPress={() => { setSelectedDate(dia); setExpandedId(null); }}
                            >
                                <Text style={[styles.diaNombreText, isSelected && styles.diaNombreActivo]}>
                                    {DIAS_CORTO[dia.getDay()]}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>

                {/* Números de días + indicador */}
                <View style={styles.diasNumRow}>
                    {semana.map((dia, i) => {
                        const isSelected = mismoDay(dia, selectedDate);
                        const isPast = dia < hoy && !mismoDay(dia, hoy);
                        const isFuture = dia > hoy && !mismoDay(dia, hoy);
                        return (
                            <TouchableOpacity
                                key={i}
                                style={styles.diaNumBtn}
                                onPress={() => { setSelectedDate(dia); setExpandedId(null); }}
                            >
                                <Text style={[
                                    styles.diaNum,
                                    isSelected && styles.diaNumActivo,
                                    isPast && styles.diaNumPasado,
                                ]}>
                                    {dia.getDate()}
                                </Text>
                                <View style={[
                                    styles.diaIndicador,
                                    isSelected && styles.diaIndicadorActivo,
                                    isPast && styles.diaIndicadorPasado,
                                    isFuture && styles.diaIndicadorFuturo,
                                ]} />
                            </TouchableOpacity>
                        );
                    })}
                </View>

            </View>

            {/* ── Lista ── */}
            <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 100, paddingTop: 16 }}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={refetch} tintColor="#1FA9A6" />
                }
                showsVerticalScrollIndicator={false}
            >
                <View style={styles.seccionRow}>
                    <Text style={styles.seccionTitulo}>Actividades del día</Text>
                    {actividades.length > 0 && (
                        <View style={styles.countBadge}>
                            <Text style={styles.countBadgeText}>{actividades.length} Actividades</Text>
                        </View>
                    )}
                </View>

                {loading && actividades.length === 0 && (
                    <ActivityIndicator color="#1FA9A6" style={{ marginTop: 40 }} />
                )}

                {error && !loading && (
                    <View style={styles.emptyBox}>
                        <Ionicons name="alert-circle-outline" size={40} color="#EF4444" />
                        <Text style={[styles.emptyText, { color: '#EF4444' }]}>{error}</Text>
                        <TouchableOpacity onPress={refetch} style={styles.retryBtn}>
                            <Text style={styles.retryText}>Reintentar</Text>
                        </TouchableOpacity>
                    </View>
                )}

                {!loading && !error && actividades.length === 0 && (
                    <View style={styles.emptyBox}>
                        <Ionicons name="calendar-outline" size={48} color="#B0DFE0" />
                        <Text style={styles.emptyText}>Sin actividades para este día</Text>
                        <Text style={styles.emptySubText}>Toca el + para agregar una</Text>
                    </View>
                )}

                {actividades.map((act, index) => {
                    const hora = horaLabel(act.startDatetime);
                    const horaAnterior = index > 0 ? horaLabel(actividades[index - 1].startDatetime) : null;
                    const mostrarHora = hora !== horaAnterior;

                    return (
                        <View key={act.id}>
                            {mostrarHora && (
                                <View style={styles.horaRow}>
                                    <Text style={styles.horaLabel}>{hora}</Text>
                                    <View style={styles.horaLinea} />
                                </View>
                            )}
                            <ActividadCard
                                actividad={act}
                                expanded={expandedId === act.id}
                                onPress={() => handleToggleCard(act.id)}
                                onLongPress={() => setModalActividad(act)}
                                onCompletar={async () => {
                                    const tieneTimer = act.timerType === 'simple' || act.timerType === 'pomodoro';
                                    const tieneVerificacion = act.verificationMethod !== 'none';

                                    // in_progress + con verificacion -> flujo de verificacion
                                    if (act.status === 'in_progress' && tieneVerificacion) {
                                        navigation.navigate('VerificationSummary', { actividad: act });
                                        return;
                                    }

                                    // pending/overdue + con timer -> navegar al timer
                                    if ((act.status === 'pending' || act.status === 'overdue') && tieneTimer) {
                                        if (tieneVerificacion) {
                                            navigation.navigate('VerificationSummary', {
                                                actividad: act,
                                                autoStartTimer: true,
                                            });
                                        } else {
                                            navigation.navigate('Timer', { actividad: act });
                                        }
                                        return;
                                    }

                                    // sin timer + sin verificacion -> completar directo
                                    if (!tieneTimer && !tieneVerificacion) {
                                        try {
                                            await completarSinVerificacionFn(act.id);
                                            actualizarActividad({ ...act, status: 'completed' });
                                        } catch { /* si ya estaba completada, ignorar */ }
                                        return;
                                    }

                                    // pending/overdue + sin timer + con verificacion -> pasar a in_progress
                                    if (act.status === 'pending' || act.status === 'overdue') {
                                        actualizarActividad({ ...act, status: 'in_progress' });
                                    }
                                }}
                            />
                        </View>
                    );
                })}
            </ScrollView>

            <ActividadModal
                actividad={modalActividad}
                visible={!!modalActividad}
                onClose={() => setModalActividad(null)}
                onEliminar={eliminarActividad}
                onEditar={(actividad) => navigation.navigate('EditarActividad', { actividad })}
                onTimer={(actividad) => navigation.navigate('Timer', { actividad })}
            />
        </View>
    );
}

// ─── StyleSheet ───────────────────────────────────────────────────────────────
const styles = StyleSheet.create({

    tituloRow: {
        paddingHorizontal: 20,
        paddingTop: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    atrasadasBadgeBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: '#EF4444',
        borderRadius: 14,
        paddingHorizontal: 10,
        paddingVertical: 5,
    },
    atrasadasBadgeText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '800',
    },
    headerTitle: {
        fontSize: 36,
        fontWeight: '900',
        color: '#0D1B3E',
    },
    headerSub: {
        fontSize: 13,
        color: '#888',
        fontStyle: 'italic',
        paddingHorizontal: 20,
        marginBottom: 10,
    },

    diasNombreBar: {
        backgroundColor: '#1FA9A6',
        flexDirection: 'row',
        paddingVertical: 8,
        paddingHorizontal: 8,
    },
    diaNombreBtn: {
        flex: 1,
        alignItems: 'center',
    },
    diaNombreText: {
        fontSize: 11,
        fontWeight: '700',
        color: 'rgba(255,255,255,0.7)',
    },
    diaNombreActivo: {
        color: '#fff',
    },

    diasNumRow: {
        flexDirection: 'row',
        backgroundColor: '#fff',
        paddingVertical: 10,
        paddingHorizontal: 8,
    },
    diaNumBtn: {
        flex: 1,
        alignItems: 'center',
        gap: 6,
    },
    diaNum: {
        fontSize: 16,
        fontWeight: '700',
        color: '#333',
    },
    diaNumActivo: {
        color: '#1FA9A6',
        fontWeight: '900',
    },
    diaNumPasado: {
        color: '#bbb',
    },
    diaIndicador: {
        width: 7,
        height: 7,
        borderRadius: 4,
        backgroundColor: '#d0eef0',
    },
    diaIndicadorActivo: {
        backgroundColor: '#1FA9A6',
    },
    diaIndicadorPasado: {
        backgroundColor: '#ddd',
    },
    diaIndicadorFuturo: {
        backgroundColor: '#b0e0e1',
    },

    seccionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 12,
    },
    seccionTitulo: {
        fontSize: 16,
        fontWeight: '700',
        color: '#0D1B3E',
    },
    countBadge: {
        backgroundColor: '#E0F7F7',
        borderRadius: 12,
        paddingHorizontal: 10,
        paddingVertical: 3,
    },
    countBadgeText: {
        fontSize: 12,
        color: '#1FA9A6',
        fontWeight: '600',
    },

    horaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 6,
        marginTop: 4,
        gap: 8,
    },
    horaLabel: {
        fontSize: 12,
        color: '#888',
        fontWeight: '600',
        width: 38,
    },
    horaLinea: {
        flex: 1,
        height: 1,
        backgroundColor: '#ddf0f0',
    },

    card: {
        borderRadius: 14,
        borderWidth: 1.5,
        borderColor: '#1FA9A6',
        padding: 14,
        marginBottom: 10,
        shadowColor: '#0D4F5C',
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 2,
    },
    cardExpanded: {
        elevation: 4,
        shadowOpacity: 0.1,
    },
    cardTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 6,
        gap: 8,
    },
    cardTitle: {
        flex: 1,
        fontSize: 15,
        fontWeight: '700',
    },

    badge: {
        borderRadius: 10,
        paddingHorizontal: 8,
        paddingVertical: 3,
    },
    badgeText: {
        fontSize: 11,
        fontWeight: '700',
    },

    metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 4,
    },
    metaText: {
        fontSize: 12,
    },
    dot: {
        width: 4,
        height: 4,
        borderRadius: 2,
    },

    expandido: {
        marginTop: 12,
        borderTopWidth: 1,
        paddingTop: 12,
        gap: 10,
    },
    expandidoFila: {
        flexDirection: 'row',
        gap: 20,
    },
    expandidoCol: {
        gap: 6,
    },
    expandidoLabel: {
        fontSize: 12,
        color: '#888',
    },
    expandidoValor: {
        fontSize: 12,
        fontWeight: '600',
        color: '#333',
    },
    btnCompletar: {
        borderRadius: 8,
        paddingVertical: 10,
        alignItems: 'center',
        marginTop: 4,
    },
    btnCompletarText: {
        color: '#fff',
        fontWeight: '700',
        fontSize: 14,
    },

    emptyBox: {
        alignItems: 'center',
        marginTop: 60,
        gap: 10,
    },
    emptyText: {
        fontSize: 15,
        color: '#888',
        fontWeight: '600',
    },
    emptySubText: {
        fontSize: 13,
        color: '#aaa',
    },
    retryBtn: {
        marginTop: 8,
        borderWidth: 1.5,
        borderColor: '#1FA9A6',
        borderRadius: 8,
        paddingHorizontal: 20,
        paddingVertical: 8,
    },
    retryText: {
        color: '#1FA9A6',
        fontWeight: '600',
    },

    fab: {
        position: 'absolute',
        right: 20,
        width: 58,
        height: 58,
        borderRadius: 29,
        backgroundColor: '#C85E02',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOpacity: 0.2,
        shadowRadius: 8,
        elevation: 6,
    },
});