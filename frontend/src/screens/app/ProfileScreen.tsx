import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Pressable, TextInput, Alert, Modal, Image, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useState, useEffect } from 'react';
import { useAuthStore } from '../../store/authStore';
import { useConfigStore } from '../../store/configStore';
import { logoutApi } from '../../api/auth';
import { updateConfig, updateRoutineMode } from '../../api/config';
import { RoutineMode, UpdateConfigDto } from '../../types/config.types';
import PermisosBloqueoGuia from '../../components/PermisosBloqueoGuia';
import Collapsible from '../actividad/components/Collapsible';
import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session/providers/google';
import {
    getGoogleCalendarStatus,
    connectGoogleCalendar,
    disconnectGoogleCalendar,
    GoogleCalendarStatus,
} from '../../api/googleCalendar';


WebBrowser.maybeCompleteAuthSession();

const MODOS_RUTINA: { value: RoutineMode; label: string; descripcion: string }[] = [
    { value: 'flexible', label: 'Flexible', descripcion: 'Sin restricciones estrictas de tiempo' },
    { value: 'normal', label: 'Normal', descripcion: 'Balance entre flexibilidad y disciplina' },
    { value: 'strict', label: 'Estricto', descripcion: 'Cumplimiento estricto de horarios' },
];

export default function ProfileScreen({ navigation }: any) {
    const insets = useSafeAreaInsets();
    const clearTokens = useAuthStore((state) => state.clearTokens);
    const config = useConfigStore((state) => state.config);
    const setConfig = useConfigStore((state) => state.setConfig);

    const [saving, setSaving] = useState(false);
    const [guardandoRecompensas, setGuardandoRecompensas] = useState(false);
    const [confirmarDesactivacion, setConfirmarDesactivacion] = useState(false);
    const [pomWork, setPomWork] = useState(String(config?.pomodoroDefaults?.workMinutes ?? ''));
    const [pomShort, setPomShort] = useState(String(config?.pomodoroDefaults?.shortBreakMinutes ?? ''));
    const [pomLong, setPomLong] = useState(String(config?.pomodoroDefaults?.longBreakMinutes ?? ''));
    const [pomCycles, setPomCycles] = useState(String(config?.pomodoroDefaults?.cycles ?? ''));
    const [pomEditado, setPomEditado] = useState(false);
    const [modalLogout, setModalLogout] = useState(false);

    // ── Google Calendar ──────────────────────────────────────────────────────
    const [gcStatus, setGcStatus] = useState<GoogleCalendarStatus | null>(null);
    const [gcLoading, setGcLoading] = useState(false);

    const [request, response, promptAsync] = AuthSession.useAuthRequest({
        clientId: process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID!,
        iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID || 'cambiame-luego',
        androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID || process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID,
        scopes: ['https://www.googleapis.com/auth/calendar'],
        redirectUri: 'https://auth.expo.io/@briva-teams/BRIVA',
        extraParams: {
            access_type: 'offline',
            prompt: 'consent',
        },
    });


    useEffect(() => {
        loadGcStatus();
    }, []);

    useEffect(() => {
        if (response?.type === 'success') {
            const code = response.params.code;
            void connectCalendar(code);
        }
    }, [response]);

    const loadGcStatus = async () => {
        try {
            const data = await getGoogleCalendarStatus();
            setGcStatus(data);
        } catch {
            // Si falla no bloqueamos la pantalla
        }
    };

    const connectCalendar = async (code: string) => {
        setGcLoading(true);
        try {
            await connectGoogleCalendar(code);
            await loadGcStatus();
        } catch {
            Alert.alert('Error', 'No se pudo conectar con Google Calendar');
        } finally {
            setGcLoading(false);
        }
    };

    const disconnectCalendar = async () => {
        setGcLoading(true);
        try {
            await disconnectGoogleCalendar();
            await loadGcStatus();
        } catch {
            Alert.alert('Error', 'No se pudo desconectar Google Calendar');
        } finally {
            setGcLoading(false);
        }
    };
    // ──────────────── CALENDARIOO────────────────────────────────────────────────────────

    const handleLogout = async () => {
        await logoutApi();
        await clearTokens();
    };

    const cambiarModoRutina = async (modo: RoutineMode) => {
        setSaving(true);
        try {
            await updateRoutineMode(modo);
            if (config) setConfig({ ...config, routineMode: modo });
        } catch {
            Alert.alert('Error', 'No se pudo actualizar el modo de rutina');
        } finally {
            setSaving(false);
        }
    };

    const guardarConfigLocal = async (datos: UpdateConfigDto) => {
        const configAnterior = config;

        // cast para evitar el error de tipos
        if (config) setConfig({ ...config, ...datos } as typeof config);

        try {
            const actualizada = await updateConfig(datos);
            setConfig(actualizada);
        } catch {
            if (configAnterior) setConfig(configAnterior);
            Alert.alert('Error', 'No se pudo guardar la configuración');
        }
    };

    const cambiarRecompensas = async (rewardsEnabled: boolean) => {
        setConfirmarDesactivacion(false);
        setGuardandoRecompensas(true);
        try {
            await guardarConfigLocal({ rewardsEnabled });
        } finally {
            setGuardandoRecompensas(false);
        }
    };

    const guardarPomodoro = async () => {
        if (!pomWork || !pomShort || !pomLong || !pomCycles) {
            Alert.alert('Error', 'Completa todos los campos del pomodoro');
            return;
        }
        await guardarConfigLocal({
            pomodoroDefaults: {
                workMinutes: Number(pomWork),
                shortBreakMinutes: Number(pomShort),
                longBreakMinutes: Number(pomLong),
                cycles: Number(pomCycles),
            },
        });
        setPomEditado(false);
    };

    return (
        <>
            <View style={{ flex: 1, backgroundColor: '#E8FFFF' }}>
                <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
                    <Text style={styles.headerTitle}><Text style={{ color: '#0D1B3E' }}>Mi </Text><Text style={{ color: '#1FA9A6' }}>Configuración</Text></Text>
                    <Text style={styles.headerSub}>Configuración y preferencias</Text>
                </View>
                <ScrollView
                    style={{ flex: 1 }}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
                    showsVerticalScrollIndicator={false}
                >

                    <View style={styles.content}>
                        <PermisosBloqueoGuia ocultarSiCompleto />

                        <Collapsible
                            titulo="Modo de rutina"
                            resumen={MODOS_RUTINA.find(modo => modo.value === config?.routineMode)?.label}
                            info={{
                                titulo: 'Modo de rutina',
                                descripcion: 'Flexible aplica menos restricciones. Normal combina flexibilidad y disciplina. Estricto pide foto y preguntas y aumenta la espera si omites la verificación.',
                            }}
                        >
                        <View style={styles.card}>
                            {MODOS_RUTINA.map((modo, index) => (
                                <TouchableOpacity
                                    key={modo.value}
                                    style={[
                                        styles.modoItem,
                                        index < MODOS_RUTINA.length - 1 && styles.itemBorder,
                                        config?.routineMode === modo.value && styles.modoItemActivo,
                                    ]}
                                    onPress={() => cambiarModoRutina(modo.value)}
                                    disabled={saving}
                                >
                                    <View style={{ flex: 1 }}>
                                        <Text style={[styles.modoLabel, config?.routineMode === modo.value && styles.modoLabelActivo]}>
                                            {modo.label}
                                        </Text>
                                        <Text style={styles.modoDesc}>{modo.descripcion}</Text>
                                    </View>
                                    {config?.routineMode === modo.value && (
                                        <Ionicons name="checkmark-circle" size={20} color="#1FA9A6" />
                                    )}
                                </TouchableOpacity>
                            ))}
                        </View>
                        </Collapsible>

                        <Text style={styles.seccionTitulo}>Gamificación</Text>
                        <View style={styles.card}>
                            <View style={styles.switchRow}>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.switchLabel}>Recompensas y XP</Text>
                                    <Text style={styles.itemDesc}>Gana puntos al completar actividades</Text>
                                </View>
                                <Pressable
                                    accessibilityRole="switch"
                                    accessibilityLabel="Recompensas y XP"
                                    accessibilityState={{ checked: config?.rewardsEnabled ?? false, disabled: saving || guardandoRecompensas || !config }}
                                    onPress={() => config?.rewardsEnabled
                                        ? setConfirmarDesactivacion(true)
                                        : void cambiarRecompensas(true)}
                                    disabled={saving || guardandoRecompensas || !config}
                                    style={styles.recompensasControl}
                                >
                                    <View style={[styles.recompensasPista, config?.rewardsEnabled && styles.recompensasPistaActiva]}>
                                        <View style={styles.recompensasPerilla} />
                                    </View>
                                </Pressable>
                            </View>
                            {confirmarDesactivacion && config?.rewardsEnabled && (
                                <View style={styles.recompensasConfirmacion}>
                                    <Text style={styles.switchLabel}>¿Desactivar recompensas y XP?</Text>
                                    <Text style={styles.itemDesc}>Tu XP acumulado se conserva. Tus actividades dejarán de sumar XP mientras estén desactivadas.</Text>
                                    <View style={styles.recompensasAcciones}>
                                        <Pressable accessibilityRole="button" onPress={() => setConfirmarDesactivacion(false)}
                                            style={styles.recompensasBoton}>
                                            <Text style={styles.recompensasCancelar}>Cancelar</Text>
                                        </Pressable>
                                        <Pressable accessibilityRole="button" disabled={guardandoRecompensas}
                                            onPress={() => void cambiarRecompensas(false)} style={styles.recompensasBoton}>
                                            <Text style={styles.recompensasDesactivar}>Desactivar</Text>
                                        </Pressable>
                                    </View>
                                </View>
                            )}
                        </View>

                        <Text style={styles.seccionTitulo}>Bloqueo de apps</Text>
                        <View style={styles.card}>
                            <TouchableOpacity
                                style={styles.navRow}
                                onPress={() => navigation.navigate('BlockedApps')}
                            >
                                <Ionicons name="shield-outline" size={20} color="#1FA9A6" />
                                <Text style={styles.navRowText}>Configurar apps bloqueadas</Text>
                                <Ionicons name="chevron-forward" size={18} color="#aaa" />
                            </TouchableOpacity>
                        </View>

                        <Text style={styles.seccionTitulo}>Notificaciones</Text>
                        <View style={styles.card}>
                            <TouchableOpacity
                                style={styles.navRow}
                                onPress={() => navigation.navigate('Notificaciones')}
                            >
                                <Ionicons name="notifications-outline" size={20} color="#1FA9A6" />
                                <Text style={styles.navRowText}>Configurar notificaciones</Text>
                                <Ionicons name="chevron-forward" size={18} color="#aaa" />
                            </TouchableOpacity>
                        </View>

                        {/* ── Google Calendar ── */}
                        <Collapsible
                            titulo="Google Calendar"
                            resumen={gcLoading ? 'Cargando…' : gcStatus?.connected ? 'Vinculado' : 'No vinculado'}
                        >
                        <View style={styles.card}>
                            {gcLoading ? (
                                <View style={styles.gcLoadingRow}>
                                    <ActivityIndicator color="#1FA9A6" />
                                    <Text style={styles.gcLoadingText}>
                                        {gcStatus?.connected ? 'Desconectando...' : 'Conectando...'}
                                    </Text>
                                </View>
                            ) : gcStatus?.connected ? (
                                <>
                                    <View style={[styles.gcInfoRow, styles.itemBorder]}>
                                        <Ionicons name="calendar" size={20} color="#1FA9A6" />
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.gcConectadoText}>Google Calendar vinculado</Text>
                                            <Text style={styles.gcSyncText}>
                                                Última sincronización: {gcStatus.lastSyncAt
                                                    ? new Date(gcStatus.lastSyncAt).toLocaleDateString('es-MX', {
                                                        day: '2-digit',
                                                        month: 'short',
                                                        hour: '2-digit',
                                                        minute: '2-digit',
                                                    })
                                                    : 'Nunca'}
                                            </Text>
                                        </View>
                                        <Ionicons name="checkmark-circle" size={20} color="#16A34A" />
                                    </View>

                                    {gcStatus.lastError && (
                                        <View style={styles.gcErrorRow}>
                                            <Ionicons name="alert-circle-outline" size={16} color="#DC2626" />
                                            <Text style={styles.gcErrorText} numberOfLines={2}>
                                                {gcStatus.lastError}
                                            </Text>
                                        </View>
                                    )}

                                    <TouchableOpacity
                                        style={styles.gcDesconectarBtn}
                                        onPress={disconnectCalendar}
                                    >
                                        <Ionicons name="unlink-outline" size={16} color="#DC2626" />
                                        <Text style={styles.gcDesconectarText}>Desvincular</Text>
                                    </TouchableOpacity>
                                </>
                            ) : (
                                <TouchableOpacity
                                    style={styles.gcConectarBtn}
                                    onPress={() => promptAsync({ showInRecents: true })}
                                    disabled={!request}
                                >
                                    <Ionicons name="calendar-outline" size={20} color="#fff" />
                                    <Text style={styles.gcConectarText}>Vincular Google Calendar</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                        </Collapsible>

                        <Collapsible
                            titulo="Pomodoro por defecto"
                            resumen={pomEditado ? 'Cambios sin guardar' : `${pomWork} min trabajo · ${pomCycles} ciclos`}
                            info={{
                                titulo: 'Pomodoro',
                                descripcion:
                                    'Alterna bloques de trabajo con descansos cortos y, tras varios ciclos, un descanso largo. Estos valores se usan al crear una actividad con timer Pomodoro.',
                            }}
                        >
                        <View style={styles.card}>
                            <View style={styles.pomGrid}>
                                <PomodoroInput label="Trabajo (min)" value={pomWork} onChange={(v) => { setPomWork(v); setPomEditado(true); }} />
                                <PomodoroInput label="Descanso corto" value={pomShort} onChange={(v) => { setPomShort(v); setPomEditado(true); }} />
                                <PomodoroInput label="Descanso largo" value={pomLong} onChange={(v) => { setPomLong(v); setPomEditado(true); }} />
                                <PomodoroInput label="Ciclos" value={pomCycles} onChange={(v) => { setPomCycles(v); setPomEditado(true); }} />
                            </View>
                            {pomEditado && (
                                <TouchableOpacity
                                    style={[styles.btnGuardar, saving && { opacity: 0.6 }]}
                                    onPress={guardarPomodoro}
                                    disabled={saving}
                                >
                                    <Ionicons name="checkmark" size={16} color="#fff" />
                                    <Text style={styles.btnGuardarText}>{saving ? 'Guardando...' : 'Guardar cambios'}</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                        </Collapsible>

                        <Text style={styles.seccionTitulo}>Cuenta</Text>
                        <View style={styles.card}>
                            <TouchableOpacity style={styles.logoutRow} onPress={() => setModalLogout(true)}>
                                <Ionicons name="log-out-outline" size={20} color="#DC2626" />
                                <Text style={styles.logoutText}>Cerrar sesión</Text>
                            </TouchableOpacity>
                        </View>

                    </View>
                </ScrollView>
            </View>

            <Modal
                visible={modalLogout}
                transparent
                animationType="fade"
                onRequestClose={() => setModalLogout(false)}
            >
                <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={() => setModalLogout(false)}
                />
                <View style={styles.modalCard}>
                    <Text style={styles.modalTitulo}>Cerrar Sesión</Text>
                    <Text style={styles.modalDesc}>
                        Tu progreso está guardado. Solo tendrás que iniciar sesión de nuevo cuando vuelvas
                    </Text>
                    <Image
                        source={require('../../../assets/cierre.png')}
                        style={styles.modalImagen}
                        resizeMode="contain"
                    />
                    <TouchableOpacity style={styles.btnEliminar} onPress={handleLogout}>
                        <Text style={styles.btnEliminarText}>Salir</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.btnCancelar} onPress={() => setModalLogout(false)}>
                        <Text style={styles.btnCancelarText}>Cancelar</Text>
                    </TouchableOpacity>
                </View>
            </Modal>
        </>
    );
}

function PomodoroInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
    return (
        <View style={styles.pomItem}>
            <Text style={styles.pomLabel}>{label}</Text>
            <View style={styles.pomInputWrapper}>
                <TextInput style={styles.pomInput} value={value} onChangeText={onChange} keyboardType="numeric" maxLength={3} />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    header: {
        backgroundColor: '#fff',
        paddingHorizontal: 20,
        paddingBottom: 16,
        shadowColor: '#0D4F5C',
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 3,
        marginBottom: 16,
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
    },
    content: {
        paddingHorizontal: 16,
    },
    seccionTitulo: {
        fontSize: 12,
        fontWeight: '700',
        color: '#888',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginTop: 20,
        marginBottom: 8,
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: 14,
        overflow: 'hidden',
        shadowColor: '#0D4F5C',
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    itemBorder: {
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
    },
    modoItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        gap: 12,
    },
    modoItemActivo: {
        backgroundColor: '#F0FAFA',
    },
    modoLabel: {
        fontSize: 15,
        fontWeight: '600',
        color: '#333',
        marginBottom: 2,
    },
    modoLabelActivo: {
        color: '#1FA9A6',
    },
    modoDesc: {
        fontSize: 12,
        color: '#999',
    },
    recompensasControl: { minWidth: 48, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
    recompensasConfirmacion: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#CBD5E1', padding: 12, gap: 6 },
    recompensasAcciones: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
    recompensasBoton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
    recompensasCancelar: { color: '#0F766E', fontWeight: '700' },
    recompensasDesactivar: { color: '#B91C1C', fontWeight: '700' },
    recompensasPista: { width: 40, height: 24, borderRadius: 12, padding: 3, justifyContent: 'center', backgroundColor: '#CBD5E1' },
    recompensasPistaActiva: { backgroundColor: '#1FA9A6', alignItems: 'flex-end' },
    recompensasPerilla: { width: 18, height: 18, borderRadius: 9, backgroundColor: '#fff' },
    switchRow: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        gap: 12,
    },
    switchLabel: {
        fontSize: 15,
        fontWeight: '600',
        color: '#333',
        marginBottom: 2,
    },
    itemDesc: {
        fontSize: 12,
        color: '#999',
    },
    pomGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        padding: 12,
        gap: 10,
    },
    pomItem: {
        width: '47%',
    },
    pomLabel: {
        fontSize: 12,
        color: '#1FA9A6',
        fontWeight: '600',
        marginBottom: 4,
    },
    pomInputWrapper: {
        borderWidth: 1.5,
        borderColor: '#d0eef0',
        borderRadius: 8,
        backgroundColor: '#fff',
    },
    pomInput: {
        paddingHorizontal: 12,
        paddingVertical: 8,
        fontSize: 14,
        color: '#333',
    },
    btnGuardar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        backgroundColor: '#1FA9A6',
        margin: 12,
        marginTop: 4,
        borderRadius: 10,
        paddingVertical: 12,
    },
    btnGuardarText: {
        color: '#fff',
        fontWeight: '700',
        fontSize: 14,
    },
    logoutRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        padding: 16,
    },
    logoutText: {
        color: '#DC2626',
        fontWeight: '600',
        fontSize: 15,
    },
    navRow: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        gap: 12,
    },
    navRowText: {
        flex: 1,
        fontSize: 15,
        fontWeight: '600',
        color: '#333',
    },

    // ── Google Calendar ──
    gcLoadingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 16,
    },
    gcLoadingText: {
        fontSize: 14,
        color: '#888',
    },
    gcInfoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        gap: 12,
    },
    gcConectadoText: {
        fontSize: 15,
        fontWeight: '600',
        color: '#333',
        marginBottom: 2,
    },
    gcSyncText: {
        fontSize: 12,
        color: '#999',
    },
    gcErrorRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 8,
        backgroundColor: '#FEF2F2',
        paddingHorizontal: 16,
        paddingVertical: 10,
    },
    gcErrorText: {
        flex: 1,
        fontSize: 12,
        color: '#DC2626',
    },
    gcDesconectarBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        padding: 14,
        paddingHorizontal: 16,
    },
    gcDesconectarText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#DC2626',
    },
    gcConectarBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        backgroundColor: '#1FA9A6',
        margin: 12,
        borderRadius: 10,
        paddingVertical: 14,
    },
    gcConectarText: {
        color: '#fff',
        fontWeight: '700',
        fontSize: 15,
    },

    // ── Modal logout ──
    modalOverlay: {
        position: 'absolute',
        top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    modalCard: {
        position: 'absolute',
        top: '20%',
        left: 32,
        right: 32,
        backgroundColor: '#fff',
        borderRadius: 24,
        padding: 24,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOpacity: 0.25,
        shadowRadius: 20,
        elevation: 12,
    },
    modalTitulo: {
        fontSize: 20,
        fontWeight: '900',
        color: '#0D1B3E',
        marginBottom: 8,
        textAlign: 'center',
    },
    modalDesc: {
        fontSize: 13,
        color: '#888',
        textAlign: 'center',
        lineHeight: 20,
        marginBottom: 16,
    },
    modalImagen: {
        width: 140,
        height: 140,
        marginBottom: 24,
    },
    btnEliminar: {
        width: '100%',
        backgroundColor: '#C85E02',
        borderRadius: 12,
        paddingVertical: 14,
        alignItems: 'center',
        marginBottom: 10,
    },
    btnEliminarText: {
        color: '#fff',
        fontWeight: '800',
        fontSize: 15,
    },
    btnCancelar: {
        width: '100%',
        backgroundColor: '#E8FFFF',
        borderRadius: 12,
        paddingVertical: 14,
        alignItems: 'center',
    },
    btnCancelarText: {
        color: '#1FA9A6',
        fontWeight: '700',
        fontSize: 15,
    },
});
