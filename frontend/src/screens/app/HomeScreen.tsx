import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    ActivityIndicator,
    RefreshControl,
} from 'react-native';
import { useState, useMemo } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useActividades } from './useActividades';
import { Actividad } from '../../types/actividades.types';
import ActividadModal from './ActividadModal';
import { useEffect } from 'react';

const DIAS_CORTO = ['DOM', 'LUN', 'MAR', 'MIE', 'JUE', 'VIE', 'SAB'];
const MESES = [
    'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];
const DIAS_LARGO = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Devuelve los 5 días centrados en hoy (2 antes, hoy, 2 después) */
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
    return m === 0
        ? `${h}:00`
        : `${h}:${String(m).padStart(2, '0')}`;
};

const duracionLabel = (minutos: number): string => {
    if (minutos < 60) return `${minutos}min`;
    const h = Math.floor(minutos / 60);
    const m = minutos % 60;
    return m === 0 ? `${h}h` : `${h}h ${m}min`;
};

// ─── mapeos de etiquetas ─────────────────────────────────────────────────────

const CATEGORIA_LABEL: Record<Actividad['category'], string> = {
    academic: 'Académica',
    health: 'Salud',
    habit: 'Hábito',
    work: 'Trabajo',
    productivity: 'Productividad',
    other: 'Otro',
};

const VERIFICACION_LABEL: Record<Actividad['verificationMethod'], string> = {
    none: 'Ninguna',
    photo: 'Fotografía',
    questions: 'Preguntas',
    both: 'Foto + Preguntas',
};

const STATUS_CONFIG: Record<
    Actividad['status'],
    { label: string; color: string; bg: string }
> = {
    completed: { label: 'Completada', color: '#16A34A', bg: '#DCFCE7' },
    in_progress: { label: 'En curso', color: '#fff', bg: '#1FA9A6' },
    overdue: { label: 'Atrasada', color: '#DC2626', bg: '#FEE2E2' },
    pending: { label: 'Pendiente', color: '#555', bg: '#F3F4F6' },
};

const PRIORITY_CONFIG: Record<
    Actividad['priority'],
    { label: string; color: string }
> = {
    high: { label: 'Alta', color: '#EF4444' },
    medium: { label: 'Media', color: '#F59E0B' },
    low: { label: 'Baja', color: '#22C55E' },
};

// ─── sub-componentes ─────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: Actividad['status'] }) {
    const cfg = STATUS_CONFIG[status];
    return (
        <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
            <Text style={[styles.badgeText, { color: cfg.color }]}>{cfg.label}</Text>
        </View>
    );
}

function MetaDot({ color = '#1FA9A6' }: { color?: string }) {
    return <View style={[styles.dot, { backgroundColor: color }]} />;
}

function ActividadCard({
    actividad,
    onPress,
    onLongPress,
    expanded,
}: {
    actividad: Actividad;
    onPress: () => void;
    onLongPress: ()=> void;
    expanded: boolean;
}) {
    const prio = PRIORITY_CONFIG[actividad.priority];

    return (
        <TouchableOpacity
            style={[styles.card, expanded && styles.cardExpanded]}
            onPress={onPress}
            onLongPress={onLongPress}
            activeOpacity={0.85}
        >
            {/* Fila superior: título + badge */}
            <View style={styles.cardTop}>
                <Text style={styles.cardTitle} numberOfLines={expanded ? undefined : 1}>
                    {actividad.title}
                </Text>
                <StatusBadge status={actividad.status} />
            </View>

            {/* Meta: duración · categoría · verificación */}
            <View style={styles.metaRow}>
                <Text style={styles.metaText}>{duracionLabel(actividad.estimatedDuration)}</Text>
                <MetaDot />
                <Text style={styles.metaText}>{CATEGORIA_LABEL[actividad.category]}</Text>
                {actividad.verificationMethod !== 'none' && (
                    <>
                        <MetaDot />
                        <Text style={styles.metaText}>
                            {VERIFICACION_LABEL[actividad.verificationMethod]}
                        </Text>
                    </>
                )}
            </View>

            {/* Expandido: detalle completo */}
            {expanded && (
                <View style={styles.expandido}>
                    <View style={styles.expandidoFila}>
                        <View style={styles.expandidoCol}>
                            <Text style={styles.expandidoLabel}>Prioridad</Text>
                            <Text style={styles.expandidoLabel}>Verificacion</Text>
                            {actividad.xpEarned > 0 && (
                                <Text style={styles.expandidoLabel}>XP</Text>
                            )}
                        </View>
                        <View style={styles.expandidoCol}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                <Ionicons name="flag" size={12} color={prio.color} />
                                <Text style={[styles.expandidoValor, { color: prio.color }]}>
                                    {prio.label}
                                </Text>
                            </View>
                            <Text style={styles.expandidoValor}>
                                {VERIFICACION_LABEL[actividad.verificationMethod]}
                            </Text>
                            {actividad.xpEarned > 0 && (
                                <Text style={[styles.expandidoValor, { color: '#1FA9A6' }]}>
                                    +{actividad.xpEarned} XP
                                </Text>
                            )}
                        </View>
                    </View>

                    {/* Botón Completar solo si está en curso */}
                    {actividad.status === 'in_progress' && (
                        <TouchableOpacity style={styles.btnCompletar}>
                            <Text style={styles.btnCompletarText}>Completar</Text>
                        </TouchableOpacity>
                    )}
                </View>
            )}
        </TouchableOpacity>
    );
}

// ─── pantalla principal ───────────────────────────────────────────────────────

export default function HomeScreen({ navigation,route }: any) {

    const [modalActividad, setModalActividad] = useState<Actividad | null>(null);



    const insets = useSafeAreaInsets();
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [expandedId, setExpandedId] = useState<string | null>(null);

    const semana = useMemo(() => getSemana(new Date()), []);
    const { actividades, loading, error, refetch, eliminarActividad, actualizarActividad } = useActividades(selectedDate);

    const fechaLarga = `${capitalize(DIAS_LARGO[selectedDate.getDay()])} ${selectedDate.getDate()} de ${MESES[selectedDate.getMonth()]}`;

    const handleToggleCard = (id: string) => {
        setExpandedId((prev) => (prev === id ? null : id));
    };

    useEffect(() => {
        const actividadActualizada = route?.params?.actividadActualizada;
        if (actividadActualizada) {
            actualizarActividad(actividadActualizada);
            // Limpia el param para que no se re-ejecute
            navigation.setParams({ actividadActualizada: undefined });
        }
    }, [route?.params?.actividadActualizada]);

    return (
        <View style={{ flex: 1, backgroundColor: '#E8FFFF' }}>

            {/* ── HEADER ── */}
            <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
                <Text style={styles.headerTitle}>Mi Agenda</Text>
                <Text style={styles.headerSub}>{fechaLarga}</Text>

                {/* Selector de semana */}
                <View style={styles.weekRow}>
                    {semana.map((dia, i) => {
                        const isSelected = mismoDay(dia, selectedDate);
                        return (
                            <TouchableOpacity
                                key={i}
                                style={[styles.dayBtn, isSelected && styles.dayBtnActivo]}
                                onPress={() => {
                                    setSelectedDate(dia);
                                    setExpandedId(null);
                                }}
                            >
                                <Text style={[styles.dayNombre, isSelected && styles.dayNombreActivo]}>
                                    {DIAS_CORTO[dia.getDay()]}
                                </Text>
                                <Text style={[styles.dayNum, isSelected && styles.dayNumActivo]}>
                                    {dia.getDate()}
                                </Text>
                                <View style={[styles.dayDot, isSelected && styles.dayDotActivo]} />
                            </TouchableOpacity>
                        );
                    })}
                </View>
            </View>

            {/* ── LISTA ── */}
            <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 100, paddingTop: 12 }}
                refreshControl={
                    <RefreshControl refreshing={loading} onRefresh={refetch} tintColor="#1FA9A6" />
                }
                showsVerticalScrollIndicator={false}
            >
                {/* Encabezado de sección */}
                <View style={styles.seccionRow}>
                    <Text style={styles.seccionTitulo}>Actividades del día</Text>
                    {actividades.length > 0 && (
                        <View style={styles.countBadge}>
                            <Text style={styles.countBadgeText}>{actividades.length} Actividades</Text>
                        </View>
                    )}
                </View>

                {/* Estado de carga */}
                {loading && actividades.length === 0 && (
                    <ActivityIndicator color="#1FA9A6" style={{ marginTop: 40 }} />
                )}

                {/* Error */}
                {error && !loading && (
                    <View style={styles.emptyBox}>
                        <Ionicons name="alert-circle-outline" size={40} color="#EF4444" />
                        <Text style={[styles.emptyText, { color: '#EF4444' }]}>{error}</Text>
                        <TouchableOpacity onPress={refetch} style={styles.retryBtn}>
                            <Text style={styles.retryText}>Reintentar</Text>
                        </TouchableOpacity>
                    </View>
                )}

                {/* Sin actividades */}
                {!loading && !error && actividades.length === 0 && (
                    <View style={styles.emptyBox}>
                        <Ionicons name="calendar-outline" size={48} color="#B0DFE0" />
                        <Text style={styles.emptyText}>Sin actividades para este día</Text>
                        <Text style={styles.emptySubText}>Toca el + para agregar una</Text>
                    </View>
                )}

                {/* Tarjetas con marcadores de hora */}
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
                                onLongPress={() => setModalActividad(act)}   // ← nuevo
                            />
                        </View>
                    );
                })}

            </ScrollView>

            {/* ── FAB ── */}
            <TouchableOpacity
                style={[styles.fab, { bottom: insets.bottom + 16 }]}
                onPress={() => navigation.navigate('CrearActividad')}
            >
                <Ionicons name="add" size={30} color="#fff" />
            </TouchableOpacity>

            <ActividadModal
                actividad={modalActividad}
                visible={!!modalActividad}
                onClose={() => setModalActividad(null)}
                onEliminar={eliminarActividad}
                onEditar={(actividad) => navigation.navigate('EditarActividad', { actividad })}
            />
        </View>
    );
}

// ─── estilos ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({

    // ── Header ──
    header: {
        backgroundColor: '#fff',
        paddingHorizontal: 20,
        paddingBottom: 0,
        shadowColor: '#0D4F5C',
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 3,
    },
    headerTitle: {
        fontSize: 32,
        fontWeight: '900',
        color: '#0D1B3E',
    },
    headerSub: {
        fontSize: 13,
        color: '#888',
        marginTop: 2,
        marginBottom: 16,
    },

    // ── Week selector ──
    weekRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingBottom: 0,
    },
    dayBtn: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: 10,
        borderRadius: 0,
        gap: 4,
    },
    dayBtnActivo: {
        borderBottomWidth: 3,
        borderBottomColor: '#1FA9A6',
    },
    dayNombre: {
        fontSize: 11,
        fontWeight: '600',
        color: '#888',
    },
    dayNombreActivo: {
        color: '#1FA9A6',
    },
    dayNum: {
        fontSize: 16,
        fontWeight: '700',
        color: '#333',
    },
    dayNumActivo: {
        color: '#1FA9A6',
    },
    dayDot: {
        width: 5,
        height: 5,
        borderRadius: 3,
        backgroundColor: '#d0eef0',
    },
    dayDotActivo: {
        backgroundColor: '#1FA9A6',
    },

    // ── Sección ──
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

    // ── Hora marcador ──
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

    // ── Card actividad ──
    card: {
        backgroundColor: '#fff',
        borderRadius: 14,
        padding: 14,
        marginBottom: 10,
        shadowColor: '#0D4F5C',
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    cardExpanded: {
        borderLeftWidth: 3,
        borderLeftColor: '#1FA9A6',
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
        color: '#0D1B3E',
    },

    // ── Badge estado ──
    badge: {
        borderRadius: 10,
        paddingHorizontal: 8,
        paddingVertical: 3,
    },
    badgeText: {
        fontSize: 11,
        fontWeight: '700',
    },

    // ── Meta ──
    metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 4,
    },
    metaText: {
        fontSize: 12,
        color: '#666',
    },
    dot: {
        width: 4,
        height: 4,
        borderRadius: 2,
    },

    // ── Expandido ──
    expandido: {
        marginTop: 12,
        borderTopWidth: 1,
        borderTopColor: '#e8f7f7',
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
        backgroundColor: '#1FA9A6',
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

    // ── Empty state ──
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

    // ── FAB ──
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