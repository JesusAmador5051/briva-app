import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Switch, TextInput, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useState } from 'react';
import { useAuthStore } from '../../store/authStore';
import { useConfigStore } from '../../store/configStore';
import { logoutApi } from '../../api/auth';
import { updateConfig, updateRoutineMode } from '../../api/config';
import { RoutineMode, UpdateConfigDto } from '../../types/config.types';

const MODOS_RUTINA: { value: RoutineMode; label: string; descripcion: string }[] = [
    { value: 'flexible', label: 'Flexible',  descripcion: 'Sin restricciones estrictas de tiempo' },
    { value: 'normal',   label: 'Normal',    descripcion: 'Balance entre flexibilidad y disciplina' },
    { value: 'strict',   label: 'Estricto',  descripcion: 'Cumplimiento estricto de horarios' },
];

export default function ProfileScreen() {
    const insets        = useSafeAreaInsets();
    const clearTokens   = useAuthStore((state) => state.clearTokens);
    const config        = useConfigStore((state) => state.config);
    const setConfig     = useConfigStore((state) => state.setConfig);

    const [saving,     setSaving]     = useState(false);
    const [pomWork,    setPomWork]    = useState(String(config?.pomodoroDefaults?.workMinutes    ?? ''));
    const [pomShort,   setPomShort]   = useState(String(config?.pomodoroDefaults?.shortBreakMinutes ?? ''));
    const [pomLong,    setPomLong]    = useState(String(config?.pomodoroDefaults?.longBreakMinutes  ?? ''));
    const [pomCycles,  setPomCycles]  = useState(String(config?.pomodoroDefaults?.cycles ?? ''));
    const [pomEditado, setPomEditado] = useState(false);

    const handleLogout = async () => {
        await logoutApi();
        await clearTokens();
    };

    const cambiarModoRutina = async (modo: RoutineMode) => {
        setSaving(true);
        try {
            await updateRoutineMode(modo);
            // actualiza solo el campo en el store sin refetch
            if (config) setConfig({ ...config, routineMode: modo });
        } catch {
            Alert.alert('Error', 'No se pudo actualizar el modo de rutina');
        } finally {
            setSaving(false);
        }
    };

    const guardarConfigLocal = async (datos: UpdateConfigDto) => {
        setSaving(true);
        try {
            const actualizada = await updateConfig(datos);
            setConfig(actualizada); // reemplaza el store con la respuesta del backend
        } catch {
            Alert.alert('Error', 'No se pudo guardar la configuración');
        } finally {
            setSaving(false);
        }
    };

    const guardarPomodoro = async () => {
        if (!pomWork || !pomShort || !pomLong || !pomCycles) {
            Alert.alert('Error', 'Completa todos los campos del pomodoro');
            return;
        }
        await guardarConfigLocal({
            pomodoroDefaults: {
                workMinutes:       Number(pomWork),
                shortBreakMinutes: Number(pomShort),
                longBreakMinutes:  Number(pomLong),
                cycles:            Number(pomCycles),
            },
        });
        setPomEditado(false);
    };

    return (
        <ScrollView
            style={{ flex: 1, backgroundColor: '#E8FFFF' }}
            contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
            showsVerticalScrollIndicator={false}
        >
            <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
                <Text style={styles.headerTitle}>Mi Perfil</Text>
                <Text style={styles.headerSub}>Configuración y preferencias</Text>
            </View>

            <View style={styles.content}>

                <Text style={styles.seccionTitulo}>Modo de rutina</Text>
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

                <Text style={styles.seccionTitulo}>Gamificación</Text>
                <View style={styles.card}>
                    <View style={styles.switchRow}>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.switchLabel}>Recompensas y XP</Text>
                            <Text style={styles.itemDesc}>Gana puntos al completar actividades</Text>
                        </View>
                        <Switch
                            value={config?.rewardsEnabled ?? false}
                            onValueChange={(value) => { guardarConfigLocal({ rewardsEnabled: value }); }}
                            trackColor={{ false: '#ddd', true: '#1FA9A6' }}
                            thumbColor={config?.rewardsEnabled ? '#fff' : '#f4f3f4'}
                            disabled={saving}
                        />
                    </View>
                </View>

                <Text style={styles.seccionTitulo}>Pomodoro por defecto</Text>
                <View style={styles.card}>
                    <View style={styles.pomGrid}>
                        <PomodoroInput label="Trabajo (min)"   value={pomWork}   onChange={(v) => { setPomWork(v);   setPomEditado(true); }} />
                        <PomodoroInput label="Descanso corto"  value={pomShort}  onChange={(v) => { setPomShort(v);  setPomEditado(true); }} />
                        <PomodoroInput label="Descanso largo"  value={pomLong}   onChange={(v) => { setPomLong(v);   setPomEditado(true); }} />
                        <PomodoroInput label="Ciclos"          value={pomCycles} onChange={(v) => { setPomCycles(v); setPomEditado(true); }} />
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

                <Text style={styles.seccionTitulo}>Cuenta</Text>
                <View style={styles.card}>
                    <TouchableOpacity style={styles.logoutRow} onPress={handleLogout}>
                        <Ionicons name="log-out-outline" size={20} color="#DC2626" />
                        <Text style={styles.logoutText}>Cerrar sesión</Text>
                    </TouchableOpacity>
                </View>

            </View>
        </ScrollView>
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
});