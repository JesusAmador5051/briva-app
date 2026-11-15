import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, RefreshControl, Alert, Modal } from 'react-native';

import { useState, useMemo, useEffect, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { getEstadoTimer } from '../../api/timer';
import type { TimerSession } from '../../types/timer.types';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';


import { useActividades } from './useActividades';
import { Actividad } from '../../types/actividades.types';

import ActividadModal from './ActividadModal';
import { CATEGORIA_LABEL, getStatusConfig, VERIFICACION_LABEL, PRIORITY_CONFIG, PRIORITY_PILL } from '../actividad/constants/actividades.cons';
import PriorityPill from '../actividad/components/PriorityPill';
import Collapsible from '../actividad/components/Collapsible';
import { getAtrasadas } from '../../api/actividades';
import { completarSinVerificacionFn } from '../../api/verification.api';
import ActividadCompletadaModal from '../../components/ActividadCompletadaModal';
import { useConfigStore } from '../../store/configStore';
import { updateRoutineMode } from '../../api/config';
import { RoutineMode } from '../../types/config.types';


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

const MODO_LABEL: Record<RoutineMode, string> = {
    flexible: 'Flexible',
    normal: 'Normal',
    strict: 'Estricto',
};

type FiltroPrioridad = 'all' | Actividad['priority'];
const FILTROS: { value: FiltroPrioridad; label: string }[] = [
    { value: 'all', label: 'Todas' },
    { value: 'high', label: 'Alta' },
    { value: 'medium', label: 'Media' },
    { value: 'low', label: 'Baja' },
];

// Mejora 22: desde cuántos días de atraso se pide confirmar antes de completar
const DIAS_ATRASO_CONFIRMAR = 2;
const DIAS_POR_PAGINA = 5;

const diasDeAtraso = (iso: string): number =>
    Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);

// Mejora 13: ¿la hora actual cae dentro del horario de silencio? (soporta cruce de medianoche)
const enSilencio = (inicio: string, fin: string, ahora: Date): boolean => {
    const aMin = (h: string) => {
        const [hh, mm] = h.split(':').map(Number);
        return hh * 60 + mm;
    };
    const n = ahora.getHours() * 60 + ahora.getMinutes();
    const i = aMin(inicio);
    const f = aMin(fin);
    return i <= f ? n >= i && n < f : n >= i || n < f;
};

function StatusBadge({ status }: { status: Actividad['status'] }) {
    const cfg = getStatusConfig(status);
    return (
        <View style={[styles.badge, { backgroundColor: cfg.bg, flexDirection: 'row', alignItems: 'center', gap: 3 }]}>
            <Ionicons name={cfg.icon as any} size={11} color={cfg.color} />
            <Text style={[styles.badgeText, { color: cfg.color }]}>{cfg.label}</Text>
        </View>
    );
}


const horaFin = (iso: string, duracionMin: number): string =>
    horaLabel(new Date(new Date(iso).getTime() + duracionMin * 60000).toISOString());

// Misma regla que ActividadModal: solo se edita lo futuro o lo de hoy que sigue pendiente
const puedeEditarActividad = (a: Actividad): boolean => {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const dia = new Date(a.startDatetime);
    dia.setHours(0, 0, 0, 0);
    return dia.getTime() > hoy.getTime() || (dia.getTime() === hoy.getTime() && a.status === 'pending');
};

function ActividadCard({
    actividad,
    onPress,
    onLongPress,
    expanded,
    onCompletar,
    onEditar,
    onEliminar,
    onTimer,
}: {
    actividad: Actividad;
    onPress: () => void;
    onLongPress: () => void;
    expanded: boolean;
    onCompletar: () => void;
    onEditar: () => void;
    onEliminar: () => void;
    onTimer: () => void;
}) {
    const completada = actividad.status === 'completed';
    const puedeCompletar =
        actividad.status === 'pending' || actividad.status === 'in_progress' || actividad.status === 'overdue';
    const tieneTimer = actividad.timerType === 'simple' || actividad.timerType === 'pomodoro';
    const [estadoTimer, setEstadoTimer] = useState<TimerSession['status'] | null>(null);
    useFocusEffect(useCallback(() => {
        if (!tieneTimer || completada || actividad.status === 'pending') return;
        let activo = true;
        void getEstadoTimer(actividad.id).then(sesion => {
            if (activo) setEstadoTimer(sesion.status);
        }).catch(error => {
            if (activo && error?.response?.status === 404) setEstadoTimer(null);
        });
        return () => { activo = false; };
    }, [actividad.id, actividad.status, completada, tieneTimer]));
    const timerFinalizado = completada || estadoTimer === 'finished';
    const etiquetaTimer = estadoTimer === 'running' ? 'Ver' : estadoTimer === 'paused' ? 'Reanudar' : 'Iniciar';
    const mostrarCompletar = puedeCompletar && (!tieneTimer || estadoTimer === 'finished');
    const colorPrioridad = PRIORITY_CONFIG[actividad.priority].color;
    const verificacion =
        actividad.verificationMethod !== 'none' ? VERIFICACION_LABEL[actividad.verificationMethod] : null;

    // Detalles que solo se ven al expandir (lo básico ya está en la tarjeta)
    const detalles: { icon: string; texto: string }[] = [];
    if (actividad.timerType === 'pomodoro') {
        detalles.push({
            icon: 'timer-outline',
            texto: actividad.pomodoroConfig
                ? `Pomodoro: ${actividad.pomodoroConfig.workMinutes} min de trabajo, ${actividad.pomodoroConfig.cyclesBeforeLongBreak} ciclos`
                : 'Timer Pomodoro',
        });
    } else if (actividad.timerType === 'simple') {
        detalles.push({ icon: 'stopwatch-outline', texto: 'Timer simple' });
    }
    if (actividad.blockedAppsEnabled) {
        detalles.push({ icon: 'shield-checkmark-outline', texto: 'Bloqueo de apps activado' });
    }
    if (actividad.xpEarned > 0 && !completada) {
        detalles.push({ icon: 'star-outline', texto: `+${actividad.xpEarned} XP` });
    }

    return (
        <TouchableOpacity
            style={[
                styles.card,
                { borderLeftColor: colorPrioridad },
                completada && styles.cardCompletada,
                expanded && styles.cardExpanded,
            ]}
            onPress={onPress}
            onLongPress={onLongPress}
            activeOpacity={0.85}
        >
            {/* Fila 1: título + estado */}
            <View style={styles.cardTop}>
                <Text style={styles.cardTitle} numberOfLines={expanded ? undefined : 2}>
                    {actividad.title}
                </Text>
                <StatusBadge status={actividad.status} />
            </View>

            {/* Fila 2: prioridad + duración · categoría */}
            <View style={styles.metaLinea}>
                <PriorityPill priority={actividad.priority} />
                <Text style={styles.metaTexto}>
                    {duracionLabel(actividad.estimatedDuration)}
                    {'  ·  '}
                    {CATEGORIA_LABEL[actividad.category]}
                </Text>
            </View>

            {/* Fila 3: horario · verificación + flecha de expandir */}
            <View style={styles.metaLinea}>
                <Ionicons name="time-outline" size={13} color="#64748B" />
                <Text style={styles.metaTexto}>
                    {horaLabel(actividad.startDatetime)} – {horaFin(actividad.startDatetime, actividad.estimatedDuration)}
                    {verificacion ? `  ·  ${verificacion}` : ''}
                </Text>
                <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={16} color="#94A3B8" />
            </View>

            {/* Fila 4: acciones (igual que en Atrasadas) */}
            <View style={styles.accionesRow}>
                {mostrarCompletar && (
                    <TouchableOpacity style={styles.btnPrimary} onPress={onCompletar}>
                        <Ionicons
                            name="checkmark-circle-outline"
                            size={14}
                            color="#fff"
                        />
                        <Text style={styles.btnPrimaryText}>Completar</Text>
                    </TouchableOpacity>
                )}
                {tieneTimer && (
                    <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel={timerFinalizado ? 'Temporizador finalizado' : `${etiquetaTimer} temporizador`}
                        disabled={timerFinalizado || !puedeCompletar}
                        onPress={onTimer}
                        style={[timerFinalizado || !puedeCompletar ? styles.timerDesactivado : styles.btnPrimary]}
                    >
                        <Ionicons name="time-outline" size={16} color={timerFinalizado || !puedeCompletar ? "#64748B" : "#fff"} />
                        {!timerFinalizado && puedeCompletar && <Text style={styles.btnPrimaryText}>{etiquetaTimer}</Text>}
                    </TouchableOpacity>
                )}

                {completada && actividad.xpEarned > 0 && (
                    <View style={styles.xpChip}>
                        <Ionicons name="star" size={11} color="#0F766E" />
                        <Text style={styles.xpChipText}>+{actividad.xpEarned} XP</Text>
                    </View>
                )}

                {puedeEditarActividad(actividad) && (
                    <TouchableOpacity style={styles.btnSecondary} onPress={onEditar}>
                        <Ionicons name="create-outline" size={14} color="#555" />
                        <Text style={styles.btnSecondaryText}>Editar</Text>
                    </TouchableOpacity>
                )}

                <TouchableOpacity
                    style={styles.btnDanger}
                    onPress={onEliminar}
                    accessibilityRole="button"
                    accessibilityLabel="Eliminar actividad"
                >
                    <Ionicons name="trash-outline" size={14} color="#DC2626" />
                </TouchableOpacity>
            </View>

            {expanded && (
                <View style={styles.expandido}>
                    {!!actividad.description && (
                        <Text style={styles.descripcion}>{actividad.description}</Text>
                    )}
                    {detalles.map((d) => (
                        <View key={d.texto} style={styles.detalleItem}>
                            <Ionicons name={d.icon as any} size={14} color="#1FA9A6" />
                            <Text style={styles.detalleTexto}>{d.texto}</Text>
                        </View>
                    ))}
                    {!actividad.description && detalles.length === 0 && (
                        <Text style={styles.sinDetalles}>Esta actividad no tiene detalles adicionales.</Text>
                    )}
                </View>
            )}
        </TouchableOpacity>
    );
}

export default function HomeScreen({ navigation, route }: any) {

    const insets = useSafeAreaInsets();


    const [modalActividad, setModalActividad] = useState<Actividad | null>(null);
    const [mostrarActividadCompletada, setMostrarActividadCompletada] = useState(false);
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [expandedId, setExpandedId] = useState<string | null>(null);

    const hoy = useMemo(() => new Date(), []);

    // Mejora 31: la franja de días se puede mover hacia adelante y hacia atrás
    const [baseSemana, setBaseSemana] = useState<Date>(() => new Date());
    const semana = useMemo(() => getSemana(baseSemana), [baseSemana]);
    const moverSemana = (dias: number) => {
        const nueva = new Date(baseSemana);
        nueva.setDate(nueva.getDate() + dias);
        setBaseSemana(nueva);
    };
    const irAHoy = () => {
        const ahoraDate = new Date();
        setBaseSemana(ahoraDate);
        setSelectedDate(ahoraDate);
        setExpandedId(null);
    };

    // Mejora 30: filtro por prioridad
    const [filtro, setFiltro] = useState<FiltroPrioridad>('all');

    // Mejoras 13, 16 y 42: indicadores de estado y atajo de modo de rutina
    const config = useConfigStore((state) => state.config);
    const setConfig = useConfigStore((state) => state.setConfig);
    const [ahora, setAhora] = useState(new Date());
    useEffect(() => {
        const id = setInterval(() => setAhora(new Date()), 60_000);
        return () => clearInterval(id);
    }, []);


    const fechaLarga = `${capitalize(DIAS_LARGO[selectedDate.getDay()])} ${selectedDate.getDate()} de ${MESES[selectedDate.getMonth()]}`;

    const { actividades, loading, refreshing, error, refetch, eliminarActividad, actualizarActividad } = useActividades(selectedDate);

    const visibles = useMemo(
        () => (filtro === 'all' ? actividades : actividades.filter((a) => a.priority === filtro)),
        [actividades, filtro]
    );

    // Conteos para el filtro por prioridad y el avance del día
    const conteos = useMemo(
        () => ({
            all: actividades.length,
            high: actividades.filter((a) => a.priority === 'high').length,
            medium: actividades.filter((a) => a.priority === 'medium').length,
            low: actividades.filter((a) => a.priority === 'low').length,
        }),
        [actividades]
    );
    const completadas = useMemo(
        () => actividades.filter((a) => a.status === 'completed').length,
        [actividades]
    );

    const modo: RoutineMode = config?.routineMode ?? 'normal';

    const notif = config?.notifications;
    const silencioConfigurado = !!(notif?.globalEnabled && notif.silenceStart && notif.silenceEnd);
    const silencioAhora = silencioConfigurado && enSilencio(notif!.silenceStart!, notif!.silenceEnd!, ahora);

    const bloqueoActivo = useMemo(() => {
        const hoyStr = ahora.toDateString();
        return actividades.some((a) => {
            if (!a.blockedAppsEnabled || a.status === 'completed') return false;
            if (new Date(a.startDatetime).toDateString() !== hoyStr) return false;
            const inicio = new Date(a.startDatetime).getTime();
            const fin = inicio + a.estimatedDuration * 60 * 1000;
            return ahora.getTime() >= inicio && ahora.getTime() <= fin;
        });
    }, [actividades, ahora]);

    const cambiarModo = async (nuevo: RoutineMode) => {
        try {
            await updateRoutineMode(nuevo);
            if (config) setConfig({ ...config, routineMode: nuevo });
        } catch {
            Alert.alert('Error', 'No se pudo cambiar el modo de rutina');
        }
    };

    const elegirModo = () => {
        const otros = (['flexible', 'normal', 'strict'] as RoutineMode[]).filter((m) => m !== modo);
        Alert.alert('Modo de rutina', `Modo actual: ${MODO_LABEL[modo]}. Cambiar a:`, [
            ...otros.map((m) => ({ text: MODO_LABEL[m], onPress: () => cambiarModo(m) })),
            { text: 'Cancelar', style: 'cancel' as const },
        ]);
    };

    // Mejora 22: pedir confirmación antes de completar algo con varios días de atraso
    const manejarCompletar = (act: Actividad) => {
        if (act.status === 'overdue') {
            const dias = diasDeAtraso(act.startDatetime);
            if (dias >= DIAS_ATRASO_CONFIRMAR) {
                Alert.alert(
                    'Actividad atrasada',
                    `Esta actividad lleva ${dias} días de atraso. ¿Confirmas que la realizaste?`,
                    [
                        { text: 'Cancelar', style: 'cancel' },
                        { text: 'Sí, la realicé', onPress: () => ejecutarCompletar(act) },
                    ]
                );
                return;
            }
        }
        ejecutarCompletar(act);
    };

    const ejecutarCompletar = async (act: Actividad) => {
        const tieneVerificacion = act.verificationMethod !== 'none';

        const puedeCompletar = act.status === 'pending' || act.status === 'overdue' || act.status === 'in_progress';

        if (puedeCompletar && tieneVerificacion) {
            navigation.navigate('VerificationSummary', {
                actividad: act,
            });
            return;
        }

        if (puedeCompletar && !tieneVerificacion) {
            try {
                await completarSinVerificacionFn(act.id);
                actualizarActividad({ ...act, status: 'completed' });
                setMostrarActividadCompletada(true);
            } catch { /* si ya estaba completada, ignorar */ }
            return;
        }

    };


    // Eliminar desde la tarjeta, con confirmación
    const confirmarEliminar = (act: Actividad) => {
        Alert.alert(
            'Eliminar actividad',
            `¿Seguro que quieres eliminar "${act.title}"? Esta acción no se puede deshacer.`,
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Eliminar',
                    style: 'destructive',
                    onPress: async () => {
                        const ok = await eliminarActividad(act.id);
                        if (!ok) Alert.alert('Error', 'No se pudo eliminar la actividad.');
                    },
                },
            ]
        );
    };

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

    const [totalAtrasadas, setTotalAtrasadas] = useState<number | null>(null);
    const [resumenAlertasVisible, setResumenAlertasVisible] = useState(false);
    const [atrasadasResumen, setAtrasadasResumen] = useState<Actividad[]>([]);
    const [estadoResumen, setEstadoResumen] = useState<'cargando' | 'listo' | 'error'>('cargando');

    const abrirResumenAlertas = async () => {
        setResumenAlertasVisible(true);
        setEstadoResumen('cargando');
        try {
            const limit = 20;
            const primera = await getAtrasadas({ page: 1, limit });
            const actividades = [...primera.data];
            for (let page = 2; page <= Math.ceil(primera.total / limit); page++) {
                const siguiente = await getAtrasadas({ page, limit });
                actividades.push(...siguiente.data);
            }
            setTotalAtrasadas(primera.total);
            setAtrasadasResumen(actividades);
            setEstadoResumen('listo');
        } catch {
            setEstadoResumen('error');
        }
    };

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

    const esAtrasada = (actividad: Actividad) =>
        actividad.status === 'overdue' || actividad.status === 'overdue_postponed';
    const atrasadasDelDia = visibles.filter(esAtrasada);
    const renderizarTarjetas = (lista: Actividad[]) => lista.map((act, index) => {
        const hora = horaLabel(act.startDatetime);
        const horaAnterior = index > 0 ? horaLabel(lista[index - 1].startDatetime) : null;
        return (
            <View key={act.id}>
                {hora !== horaAnterior && (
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
                    onEditar={() => navigation.navigate('EditarActividad', { actividad: act })}
                    onEliminar={() => confirmarEliminar(act)}
                    onCompletar={() => manejarCompletar(act)}
                    onTimer={() => navigation.navigate('Timer', { actividad: act })}
                />
            </View>
        );
    });

    return (
        <View style={{ flex: 1, backgroundColor: '#E8FFFF' }}>
            {mostrarActividadCompletada && (
                <ActividadCompletadaModal resultado={null} onContinuar={() => setMostrarActividadCompletada(false)} />
            )}

            {/* ── Header ── */}
            <View style={{ paddingTop: insets.top, backgroundColor: '#fff' }}>
                {/* Título + badge atrasadas */}
                <View style={styles.tituloRow}>
                    <Text style={styles.headerTitle}>
                        Mi <Text style={{ color: '#1FA9A6' }}>Agenda</Text>
                    </Text>
                        <TouchableOpacity
                            style={[styles.atrasadasBadgeBtn, !totalAtrasadas && { backgroundColor: '#0F766E' }]}
                            onPress={abrirResumenAlertas}
                            accessibilityRole="button"
                            accessibilityLabel="Resumen de alertas"
                            activeOpacity={0.75}
                        >
                            <Ionicons name="notifications-outline" size={17} color="#fff" />
                            {!!totalAtrasadas && <Text style={styles.atrasadasBadgeText}>{totalAtrasadas}</Text>}
                        </TouchableOpacity>
                </View>
                <View style={styles.fechaRow}>
                    <Text style={[styles.headerSub, { marginBottom: 0 }]}>{fechaLarga}</Text>
                    {!mismoDay(selectedDate, hoy) && (
                        <TouchableOpacity onPress={irAHoy} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                            <Text style={styles.irHoyText}>Ir a hoy</Text>
                        </TouchableOpacity>
                    )}
                </View>

                {/* Mejoras 13, 16 y 42: modos activos siempre visibles + atajo de modo */}
                <View style={styles.estadoRow}>
                    <TouchableOpacity style={styles.estadoChip} onPress={elegirModo} activeOpacity={0.7}>
                        <Ionicons name="speedometer-outline" size={13} color="#0F766E" />
                        <Text style={styles.estadoChipText}>Modo {MODO_LABEL[modo]}</Text>
                        <Ionicons name="chevron-down" size={12} color="#0F766E" />
                    </TouchableOpacity>
                    {bloqueoActivo && (
                        <View style={[styles.estadoChip, styles.estadoChipAlerta]}>
                            <Ionicons name="shield-checkmark-outline" size={13} color="#B45309" />
                            <Text style={[styles.estadoChipText, { color: '#B45309' }]}>Bloqueo de apps activo</Text>
                        </View>
                    )}
                    {silencioConfigurado && (
                        <View style={[styles.estadoChip, silencioAhora && styles.estadoChipSilencio]}>
                            <Ionicons name="moon-outline" size={13} color="#475569" />
                            <Text style={[styles.estadoChipText, { color: '#475569' }]}>
                                {silencioAhora
                                    ? `Silencio activo hasta ${notif!.silenceEnd}`
                                    : `Silencio de ${notif!.silenceStart} a ${notif!.silenceEnd}`}
                            </Text>
                        </View>
                    )}
                </View>

                {/* Barra teal con nombres de días */}
                <View style={styles.diasNombreBar}>
                    <TouchableOpacity
                        style={styles.diaFlecha}
                        onPress={() => moverSemana(-DIAS_POR_PAGINA)}
                        accessibilityLabel="Días anteriores"
                    >
                        <Ionicons name="chevron-back" size={18} color="#fff" />
                    </TouchableOpacity>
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
                    <TouchableOpacity
                        style={styles.diaFlecha}
                        onPress={() => moverSemana(DIAS_POR_PAGINA)}
                        accessibilityLabel="Días siguientes"
                    >
                        <Ionicons name="chevron-forward" size={18} color="#fff" />
                    </TouchableOpacity>
                </View>

                {/* Números de días + indicador */}
                <View style={styles.diasNumRow}>
                    <View style={styles.diaFlecha} />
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
                    <View style={styles.diaFlecha} />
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
                {actividades.length > 0 && (
                    <>
                        <View style={styles.filtroHeader}>
                            <Text style={styles.filtroCaption}>Filtrar por prioridad</Text>
                            <Text style={styles.progresoTexto}>
                                {completadas} de {actividades.length} {actividades.length === 1 ? 'completada' : 'completadas'}
                            </Text>
                        </View>
                        <View style={styles.segmento}>
                            {FILTROS.map((f) => {
                                const activo = filtro === f.value;
                                const n = conteos[f.value];
                                return (
                                    <TouchableOpacity
                                        key={f.value}
                                        style={[styles.segmentoItem, activo && styles.segmentoItemActivo]}
                                        onPress={() => { setFiltro(f.value); setExpandedId(null); }}
                                        activeOpacity={0.8}
                                        accessibilityRole="button"
                                        accessibilityState={{ selected: activo }}
                                        accessibilityLabel={`${f.label}, ${n}`}
                                    >
                                        <Text style={[styles.segmentoText, activo && styles.segmentoTextActivo]}>
                                            {f.label}
                                        </Text>
                                        <View style={[styles.segmentoCount, activo && styles.segmentoCountActivo]}>
                                            <Text style={[styles.segmentoCountText, activo && styles.segmentoCountTextActivo]}>
                                                {n}
                                            </Text>
                                        </View>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                    </>
                )}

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

                {!loading && !error && actividades.length > 0 && visibles.length === 0 && (
                    <View style={styles.emptyBox}>
                        <Ionicons name="funnel-outline" size={40} color="#B0DFE0" />
                        <Text style={styles.emptyText}>Sin actividades con esa prioridad</Text>
                        <TouchableOpacity onPress={() => setFiltro('all')} style={styles.retryBtn}>
                            <Text style={styles.retryText}>Ver todas</Text>
                        </TouchableOpacity>
                    </View>
                )}

                {renderizarTarjetas(visibles.filter(actividad => !esAtrasada(actividad)))}
                {atrasadasDelDia.length > 0 && (
                    <Collapsible key={selectedDate.toDateString()} titulo={`Atrasadas (${atrasadasDelDia.length})`}>
                        {renderizarTarjetas(atrasadasDelDia)}
                    </Collapsible>
                )}
            </ScrollView>

            <Modal
                visible={resumenAlertasVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setResumenAlertasVisible(false)}
            >
                <View style={styles.alertasFondo}>
                    <View style={styles.alertasModal} accessibilityViewIsModal>
                        <View style={styles.alertasTituloRow}>
                            <Text style={styles.alertasTitulo}>Resumen de alertas</Text>
                            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Cerrar resumen" hitSlop={8}
                                onPress={() => setResumenAlertasVisible(false)}>
                                <Ionicons name="close" size={24} color="#334155" />
                            </TouchableOpacity>
                        </View>
                        <Text style={styles.alertasTotal}>{totalAtrasadas === null ? 'Total de atrasadas no disponible' :
                            totalAtrasadas === 1 ? '1 actividad atrasada' : `${totalAtrasadas} actividades atrasadas`}</Text>
                        {!notif ? (
                            <Text style={styles.alertasTexto}>Configuración de notificaciones no disponible</Text>
                        ) : !notif.globalEnabled || (!notif.notifyUpcoming && !notif.notifyOverdue) ? (
                            <View style={styles.alertasConfig}>
                                <Text style={styles.alertasAvisoTitulo}>Notificaciones desactivadas</Text>
                                <Text style={styles.alertasAvisoTexto}>Puedes activarlas en Configuración.</Text>
                                <TouchableOpacity accessibilityRole="button" onPress={() => {
                                    setResumenAlertasVisible(false);
                                    navigation.navigate('Notificaciones');
                                }}>
                                    <Text style={styles.alertasConfigEnlace}>Abrir configuración de notificaciones</Text>
                                </TouchableOpacity>
                            </View>
                        ) : (
                            <View style={styles.alertasConfig}>
                                {notif.notifyUpcoming && (
                                    <Text style={styles.alertasAvisoTexto}>
                                        Recordatorios <Text style={styles.alertasAvisoTitulo}>{notif.anticipationMinutes} min antes</Text>
                                    </Text>
                                )}
                                {notif.notifyOverdue && <Text style={styles.alertasAvisoTexto}>Alertas de actividades atrasadas</Text>}
                                {silencioConfigurado && (
                                    <Text style={styles.alertasAvisoTexto}>{silencioAhora ? 'Silencio activo' : 'Horario de silencio'} · {notif.silenceStart} a {notif.silenceEnd}</Text>
                                )}
                            </View>
                        )}
                        {estadoResumen === 'cargando' && <ActivityIndicator accessibilityLabel="Cargando atrasadas" />}
                        {estadoResumen === 'error' && (
                            <TouchableOpacity accessibilityRole="button" onPress={abrirResumenAlertas}>
                                <Text style={styles.alertasTexto}>No se pudo cargar el detalle. Reintentar</Text>
                            </TouchableOpacity>
                        )}
                        {estadoResumen === 'listo' && (
                            <>
                            <View style={styles.alertasConteos}>
                                <Text style={styles.alertasPrioridad}>Prioridad</Text>
                                {(['high', 'medium', 'low'] as const).map(prioridad => (
                                    <Text key={prioridad} style={[styles.alertasConteo, {
                                        color: PRIORITY_PILL[prioridad].fg,
                                        backgroundColor: PRIORITY_PILL[prioridad].bg,
                                    }]}>
                                        {PRIORITY_PILL[prioridad].label} {atrasadasResumen.filter(actividad => actividad.priority === prioridad).length}
                                    </Text>
                                ))}
                            </View>
                            {atrasadasResumen.length > 0 && (
                                <ScrollView style={styles.alertasLista} contentContainerStyle={styles.alertasListaContenido}>
                                    {atrasadasResumen.map((actividad, index) => (
                                        <View key={actividad.id} style={[styles.alertasTarea, index > 0 && styles.alertasSeparador]}>
                                            <Ionicons name="time-outline" size={16} color="#0F766E" />
                                            <Text style={styles.alertasNombre}>{actividad.title}</Text>
                                        </View>
                                    ))}
                                </ScrollView>
                            )}
                            </>
                        )}
                        <TouchableOpacity accessibilityRole="button" style={styles.alertasIr}
                            onPress={() => {
                                setResumenAlertasVisible(false);
                                irAAtrasadas();
                            }}>
                            <Text style={styles.alertasIrTexto}>Ir a atrasadas</Text>
                            <Ionicons name="arrow-forward" size={16} color="#fff" />
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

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
    alertasFondo: { flex: 1, backgroundColor: '#0F172A66', justifyContent: 'center', padding: 24 },
    alertasModal: { backgroundColor: '#fff', borderRadius: 18, padding: 18, gap: 12, maxHeight: '90%', width: '100%', maxWidth: 380, alignSelf: 'center', elevation: 8 },
    alertasConteos: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 9 },
    alertasConteo: { fontWeight: '700', borderRadius: 12, paddingHorizontal: 9, paddingVertical: 5 },
    alertasLista: { flexGrow: 0, flexShrink: 1, borderWidth: 1, borderColor: '#B2E8E6', borderRadius: 14, backgroundColor: '#F5FCFC' },
    alertasListaContenido: { paddingHorizontal: 14 },
    alertasTarea: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
    alertasSeparador: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#B2E8E6' },
    alertasNombre: { flex: 1, color: '#0D1B3E', fontWeight: '600' },
    alertasPrioridad: { color: '#0F172A', fontWeight: '700' },
    alertasTexto: { color: '#334155' },
    alertasTotal: { color: '#9A3412', fontWeight: '700', textAlign: 'center' },
    alertasConfig: { padding: 10, borderRadius: 14, borderWidth: 1, borderColor: '#F59E0B', backgroundColor: '#FEF9E7', gap: 6, alignItems: 'center' },
    alertasAvisoTitulo: { color: '#C85E02', fontWeight: '700' },
    alertasAvisoTexto: { color: '#92400E' },
    alertasConfigEnlace: { color: '#92400E', fontWeight: '700' },
    alertasTituloRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
    alertasTitulo: { flex: 1, fontSize: 20, fontWeight: '800', color: '#0F172A', textAlign: 'center' },
    alertasIr: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, padding: 12, backgroundColor: '#0F766E', borderRadius: 10 },
    alertasIrTexto: { color: '#fff', fontWeight: '700' },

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
    diaFlecha: {
        width: 28,
        alignItems: 'center',
        justifyContent: 'center',
    },
    fechaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingRight: 20,
        marginBottom: 8,
    },
    irHoyText: { fontSize: 12, fontWeight: '700', color: '#1FA9A6' },
    estadoRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 6,
        paddingHorizontal: 20,
        marginBottom: 10,
    },
    estadoChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: '#E0F7F7',
        borderRadius: 12,
        paddingHorizontal: 10,
        paddingVertical: 4,
    },
    estadoChipAlerta: { backgroundColor: '#FEF3C7' },
    estadoChipSilencio: { backgroundColor: '#E2E8F0' },
    estadoChipText: { fontSize: 12, lineHeight: 16, fontWeight: '600', color: '#0F766E' },
    menuBtn: { paddingLeft: 2 },
    catRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
    filtroRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
    filtroChip: {
        paddingHorizontal: 14,
        paddingVertical: 6,
        borderRadius: 16,
        borderWidth: 1.5,
        borderColor: '#d0eef0',
        backgroundColor: '#fff',
    },
    filtroChipActivo: { backgroundColor: '#1FA9A6', borderColor: '#1FA9A6' },
    filtroText: { fontSize: 12, lineHeight: 16, fontWeight: '600', color: '#1FA9A6' },
    filtroTextActivo: { color: '#fff' },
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
        borderWidth: 1,
        borderLeftWidth: 4,
        borderColor: '#E2E8F0',
        backgroundColor: '#FFFFFF',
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
        marginBottom: 8,
        gap: 8,
    },
    cardTitle: {
        flex: 1,
        fontSize: 15,
        fontWeight: '700',
        color: '#0D1B3E',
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
        columnGap: 12,
        rowGap: 4,
        marginTop: 8,
    },
    metaLinea: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
    // flex: 1 -> el ancho lo da la fila, no el contenido; fontWeight explícito -> se mide igual que se pinta
    metaTexto: { flex: 1, fontSize: 12, lineHeight: 16, fontWeight: '600', color: '#64748B' },
    accionesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginTop: 12 },
    timerDesactivado: { backgroundColor: "#F1F5F9", borderRadius: 8, padding: 8 },
    btnPrimary: {
        backgroundColor: '#1FA9A6',
        flexDirection: 'row', alignItems: 'center', gap: 4,
        borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8,
    },
    btnPrimaryText: { color: '#fff', fontSize: 12, fontWeight: '700' },
    btnSecondary: {
        flexDirection: 'row', alignItems: 'center', gap: 4,
        backgroundColor: '#F3F4F6', borderRadius: 8,
        paddingHorizontal: 12, paddingVertical: 8,
    },
    btnSecondaryText: { color: '#555', fontSize: 12, fontWeight: '600' },
    btnDanger: {
        marginLeft: 'auto',
        backgroundColor: '#FEE2E2', borderRadius: 8,
        padding: 8, alignItems: 'center', justifyContent: 'center',
    },
    metaText: {
        fontSize: 12,
        lineHeight: 16,
        color: '#64748B',
        flexShrink: 1,
        paddingRight: 3,
    },
    dot: {
        width: 4,
        height: 4,
        borderRadius: 2,
        backgroundColor: '#CBD5E1',
    },

    expandido: {
        marginTop: 12,
        borderTopWidth: 1,
        borderTopColor: '#E2E8F0',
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
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 6,
        backgroundColor: '#1FA9A6',
        borderRadius: 8,
        paddingVertical: 10,
        alignItems: 'center',
        marginTop: 10,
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
        fontWeight: '500',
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

    // ── Sección "Actividades del día" ──
    progresoTexto: { fontSize: 12, fontWeight: '600', color: '#0F766E' },
    filtroHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
    filtroCaption: { fontSize: 12, lineHeight: 16, fontWeight: '600', color: '#64748B' },
    segmento: {
        flexDirection: 'row',
        backgroundColor: '#fff',
        borderRadius: 14,
        padding: 4,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#d0eef0',
    },
    segmentoItem: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 5,
        paddingVertical: 8,
        borderRadius: 10,
    },
    segmentoItemActivo: { backgroundColor: '#1FA9A6' },
    segmentoText: { fontSize: 12, lineHeight: 16, fontWeight: '700', color: '#475569' },
    segmentoTextActivo: { color: '#fff' },
    segmentoCount: {
        minWidth: 18,
        paddingHorizontal: 5,
        borderRadius: 9,
        backgroundColor: '#E0F7F7',
        alignItems: 'center',
    },
    segmentoCountActivo: { backgroundColor: 'rgba(255,255,255,0.3)' },
    segmentoCountText: { fontSize: 11, lineHeight: 16, fontWeight: '700', color: '#0F766E' },
    segmentoCountTextActivo: { color: '#fff' },

    // ── Tarjeta ──
    cardCompletada: { opacity: 0.8 },
    chipsRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
    xpChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        backgroundColor: '#E0F7F7',
        borderRadius: 999,
        paddingHorizontal: 8,
        paddingVertical: 3,
    },
    xpChipText: { fontSize: 11, fontWeight: '700', color: '#0F766E' },
    chevron: { marginLeft: 'auto' },
    descripcion: { fontSize: 13, color: '#475569', lineHeight: 19 },
    detalleItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    detalleTexto: { flex: 1, fontSize: 12, color: '#334155' },
    sinDetalles: { fontSize: 12, color: '#94A3B8', fontStyle: 'italic' },
});
