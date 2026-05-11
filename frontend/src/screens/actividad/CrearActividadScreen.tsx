import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    ScrollView,
    Switch,
    Alert,
} from 'react-native';
import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCrearActividad } from './UseCrearActividad';

const CATEGORIAS = [
    { value: 'academic', label: 'Académico', icon: '📚' },
    { value: 'health', label: 'Salud', icon: '🏃' },
    { value: 'habit', label: 'Hábito', icon: '🔁' },
    { value: 'work', label: 'Trabajo', icon: '💼' },
    { value: 'productivity', label: 'Productividad', icon: '⚡' },
    { value: 'other', label: 'Otro', icon: '🗂️' },
] as const;

const PRIORIDADES = [
    { value: 'high', label: 'Alta', color: '#EF4444' },
    { value: 'medium', label: 'Media', color: '#F59E0B' },
    { value: 'low', label: 'Baja', color: '#22C55E' },
] as const;

const TIMER_TYPES = [
    { value: 'none', label: 'Sin timer', icon: '🚫' },
    { value: 'simple', label: 'Simple', icon: '⏱️' },
    { value: 'pomodoro', label: 'Pomodoro', icon: '🍅' },
] as const;

const VERIFICACIONES = [
    { value: 'none', label: 'Ninguna' },
    { value: 'photo', label: 'Foto' },
    { value: 'questions', label: 'Preguntas' },
    { value: 'both', label: 'Ambos' },
] as const;

export default function CrearActividadScreen({ navigation }: any) {

    const insets = useSafeAreaInsets();
    const [mostrarFecha, setMostrarFecha] = useState(false);
    const [mostrarHora, setMostrarHora] = useState(false);

    const {
        pasoActual, errors,
        titulo, setTitulo,
        descripcion, setDescripcion,
        categoria, setCategoria,
        fechaHora, setFechaHora,
        duracion, setDuracion,
        timerType, setTimerType,
        pomodoroTrabajo, setPomodoroTrabajo,
        pomodoroDescanso, setPomodoroDescanso,
        pomodoroLargo, setPomodoroLargo,
        pomodoroCiclos, setPomodoroCiclos,
        prioridad, setPrioridad,
        verificacion, setVerificacion,
        blockedApps, setBlockedApps,
        handleSiguiente,
        handleAtras,
        handleGuardar,
    } = useCrearActividad();

    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    const validarFechaHora = (nuevaFechaHora: Date): boolean => {
        const ahora = new Date();
        if (nuevaFechaHora < ahora) {
            Alert.alert(
                'Fecha u hora inválida',
                'No puedes seleccionar una fecha u hora que ya pasó.',
                [{ text: 'Entendido', style: 'default' }]
            );
            return false;
        }
        return true;
    };

    const handleCambioFecha = (_event: any, selectedDate?: Date) => {
        setMostrarFecha(false);
        if (!selectedDate) return;
        const nueva = new Date(selectedDate);
        nueva.setHours(fechaHora.getHours(), fechaHora.getMinutes(), 0, 0);
        if (validarFechaHora(nueva)) setFechaHora(nueva);
    };

    const handleCambioHora = (_event: any, selectedDate?: Date) => {
        setMostrarHora(false);
        if (!selectedDate) return;
        const nueva = new Date(fechaHora);
        nueva.setHours(selectedDate.getHours(), selectedDate.getMinutes(), 0, 0);
        if (validarFechaHora(nueva)) setFechaHora(nueva);
    };

    const fechaFormateada = fechaHora.toLocaleDateString('es-MX', {
        day: '2-digit', month: '2-digit', year: 'numeric',
    });

    const horaFormateada = fechaHora.toLocaleTimeString('es-MX', {
        hour: '2-digit', minute: '2-digit', hour12: true,
    });

    return (
        <View style={{ flex: 1, backgroundColor: '#FFFF' }}>

            {/* ══════════════════════════════════════════
                FONDO CELESTE que respeta el notch
            ══════════════════════════════════════════ */}
            <View style={{ height: insets.top, backgroundColor: '#FFFF' }} />

            {/* ══════════════════════════════════════════
                HEADER BLANCO: flecha + título
                Con pequeño margen superior para separarlo del notch
            ══════════════════════════════════════════ */}
            <View style={styles.headerCard}>
                <View style={styles.topRow}>
                    <TouchableOpacity
                        onPress={() => pasoActual > 1 ? handleAtras() : navigation?.goBack()}
                        style={styles.backBtn}
                    >
                        <Ionicons name="arrow-back" size={24} color="#1FA9A6" />
                    </TouchableOpacity>

                    <View style={{ marginLeft: 12 }}>
                        <Text style={styles.headerTitulo}>Agregar</Text>
                        <Text style={styles.headerSubtituloTeal}>actividad</Text>
                        <Text style={styles.headerCaption}>Completa los campos obligatorios</Text>
                    </View>
                </View>
            </View>

            {/* ══════════════════════════════════════════
                CONTENIDO SCROLLEABLE
            ══════════════════════════════════════════ */}
            <ScrollView
                style={{ flex: 1, backgroundColor: '#E8FFFF' }}
                contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
                keyboardShouldPersistTaps="always"
            >
                <View style={styles.card}>

                    {/* ── STEPPER centrado dentro del card ── */}
                    <View style={styles.stepsRow}>
                        {[1, 2, 3].map((n) => (
                            <View key={n} style={styles.stepItem}>
                                <View style={[
                                    styles.stepCircle,
                                    pasoActual === n && styles.stepCircleActivo,
                                    pasoActual > n && styles.stepCircleHecho,
                                ]}>
                                    {pasoActual > n
                                        ? <Ionicons name="checkmark" size={14} color="#fff" />
                                        : <Text style={[styles.stepNum, pasoActual === n && styles.stepNumActivo]}>{n}</Text>
                                    }
                                </View>
                                {n < 3 && <View style={[styles.stepLinea, pasoActual > n && styles.stepLineaHecha]} />}
                            </View>
                        ))}
                    </View>

                    {/* Línea separadora */}
                    <View style={styles.separador} />

                    {/* ── Título de sección ── */}
                    {pasoActual === 1 && (
                        <View style={styles.seccionHeader}>
                            <Text style={styles.seccionTitulo}>
                                <Text style={styles.seccionNegro}>Informacion y </Text>
                                <Text style={styles.seccionTeal}>detalles</Text>
                            </Text>
                            <Text style={styles.seccionSub}>¿Que es lo que quieres lograr?</Text>
                        </View>
                    )}
                    {pasoActual === 2 && (
                        <View style={styles.seccionHeader}>
                            <Text style={styles.seccionTitulo}>
                                <Text style={styles.seccionNegro}>Tiempo y </Text>
                                <Text style={styles.seccionNaranja}>duración</Text>
                            </Text>
                            <Text style={styles.seccionSub}>¿Cuándo y por cuánto tiempo?</Text>
                        </View>
                    )}
                    {pasoActual === 3 && (
                        <View style={styles.seccionHeader}>
                            <Text style={styles.seccionTitulo}>
                                <Text style={styles.seccionNegro}>Prioridad y </Text>
                                <Text style={styles.seccionTeal}>Verificacion</Text>
                            </Text>
                            <Text style={styles.seccionSub}>¿Qué tan importante es?</Text>
                        </View>
                    )}

                    {/* ────────── PASO 1 ────────── */}
                    {pasoActual === 1 && (
                        <View>
                            <Text style={styles.label}>Nombre</Text>
                            <View style={[styles.inputWrapper, errors.titulo && styles.inputError]}>
                                <TextInput
                                    style={styles.input}
                                    value={titulo}
                                    onChangeText={setTitulo}
                                    placeholder=""
                                    placeholderTextColor="#bbb"
                                />
                            </View>

                            <Text style={styles.label}>Descripción</Text>
                            <View style={styles.inputWrapper}>
                                <TextInput
                                    style={[styles.input, { height: 90, textAlignVertical: 'top' }]}
                                    value={descripcion}
                                    onChangeText={setDescripcion}
                                    placeholder=""
                                    placeholderTextColor="#bbb"
                                    multiline
                                />
                            </View>

                            <Text style={styles.label}>Categoria</Text>
                            <View style={[styles.inputWrapper, errors.categoria && styles.inputError]}>
                                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }}>
                                    <View style={{ flexDirection: 'row', gap: 8, padding: 8 }}>
                                        {CATEGORIAS.map((c) => (
                                            <TouchableOpacity
                                                key={c.value}
                                                onPress={() => setCategoria(c.value)}
                                                style={[styles.chipInline, categoria === c.value && styles.chipInlineActivo]}
                                            >
                                                <Text style={{ marginRight: 3, fontSize: 12 }}>{c.icon}</Text>
                                                <Text style={[styles.chipInlineText, categoria === c.value && styles.chipInlineTextActivo]}>
                                                    {c.label}
                                                </Text>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                </ScrollView>
                            </View>
                        </View>
                    )}

                    {/* ────────── PASO 2 ────────── */}
                    {pasoActual === 2 && (
                        <View>
                            <View style={styles.rowDos}>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.labelNaranja}>Fecha inicio</Text>
                                    <TouchableOpacity
                                        style={[styles.inputWrapper, errors.fechaHora && styles.inputError]}
                                        onPress={() => setMostrarFecha(true)}
                                        activeOpacity={0.7}
                                    >
                                        <Text style={styles.inputPickerText}>{fechaFormateada}</Text>
                                    </TouchableOpacity>
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.labelNaranja}>Hora</Text>
                                    <TouchableOpacity
                                        style={[styles.inputWrapper, errors.fechaHora && styles.inputError]}
                                        onPress={() => setMostrarHora(true)}
                                        activeOpacity={0.7}
                                    >
                                        <Text style={styles.inputPickerText}>{horaFormateada}</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>

                            {mostrarFecha && (
                                <DateTimePicker value={fechaHora} mode="date" display="default" minimumDate={hoy} onChange={handleCambioFecha} />
                            )}
                            {mostrarHora && (
                                <DateTimePicker value={fechaHora} mode="time" display="default" is24Hour={false} onChange={handleCambioHora} />
                            )}

                            {errors.fechaHora && (
                                <Text style={styles.errorInline}>⚠️ La fecha y hora no pueden ser en el pasado</Text>
                            )}

                            <Text style={styles.labelNaranja}>Duración estimada (min)</Text>
                            <View style={[styles.inputWrapper, { height: 70 }, errors.duracion && styles.inputError]}>
                                <TextInput
                                    style={[styles.input, { textAlignVertical: 'top', paddingTop: 10 }]}
                                    value={duracion}
                                    onChangeText={setDuracion}
                                    placeholder=""
                                    placeholderTextColor="#bbb"
                                    keyboardType="numeric"
                                />
                            </View>

                            <Text style={styles.label}>Tipo de timer</Text>
                            <View style={styles.chipRow}>
                                {TIMER_TYPES.map((t) => (
                                    <TouchableOpacity
                                        key={t.value}
                                        onPress={() => setTimerType(t.value)}
                                        style={[styles.chip, timerType === t.value && styles.chipActivo]}
                                    >
                                        <Text style={{ marginRight: 4 }}>{t.icon}</Text>
                                        <Text style={[styles.chipText, timerType === t.value && styles.chipTextActivo]}>
                                            {t.label}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>

                            {timerType === 'pomodoro' && (
                                <View style={styles.pomoBox}>
                                    <Text style={styles.pomoTitle}>⚙️ Configuración Pomodoro</Text>
                                    <View style={styles.rowDos}>
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.label}>Trabajo (min)</Text>
                                            <View style={styles.inputWrapper}>
                                                <TextInput style={styles.input} value={pomodoroTrabajo} onChangeText={setPomodoroTrabajo} keyboardType="numeric" />
                                            </View>
                                        </View>
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.label}>Descanso corto</Text>
                                            <View style={styles.inputWrapper}>
                                                <TextInput style={styles.input} value={pomodoroDescanso} onChangeText={setPomodoroDescanso} keyboardType="numeric" />
                                            </View>
                                        </View>
                                    </View>
                                    <View style={styles.rowDos}>
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.label}>Descanso largo</Text>
                                            <View style={styles.inputWrapper}>
                                                <TextInput style={styles.input} value={pomodoroLargo} onChangeText={setPomodoroLargo} keyboardType="numeric" />
                                            </View>
                                        </View>
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.label}>Ciclos</Text>
                                            <View style={styles.inputWrapper}>
                                                <TextInput style={styles.input} value={pomodoroCiclos} onChangeText={setPomodoroCiclos} keyboardType="numeric" />
                                            </View>
                                        </View>
                                    </View>
                                </View>
                            )}
                        </View>
                    )}

                    {/* ────────── PASO 3 ────────── */}
                    {pasoActual === 3 && (
                        <View>
                            <Text style={styles.label}>Prioridad</Text>
                            <View style={styles.chipRow}>
                                {PRIORIDADES.map((p) => (
                                    <TouchableOpacity
                                        key={p.value}
                                        onPress={() => setPrioridad(p.value)}
                                        style={[
                                            styles.chip,
                                            prioridad === p.value && {
                                                borderColor: p.color,
                                                backgroundColor: p.color + '18',
                                            }
                                        ]}
                                    >
                                        <Text style={[
                                            styles.chipText,
                                            prioridad === p.value && { color: p.color, fontWeight: '700' }
                                        ]}>
                                            {p.label}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>

                            <Text style={styles.label}>Verificacion</Text>
                            <View style={styles.chipRow}>
                                {VERIFICACIONES.map((v) => (
                                    <TouchableOpacity
                                        key={v.value}
                                        onPress={() => setVerificacion(v.value)}
                                        style={[styles.chip, verificacion === v.value && styles.chipActivo]}
                                    >
                                        <Text style={[styles.chipText, verificacion === v.value && styles.chipTextActivo]}>
                                            {v.label}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>

                            <View style={styles.switchRow}>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.label}>Bloquear aplicaciones</Text>
                                    <Text style={styles.switchDesc}>Mantén el foco bloqueando distracciones</Text>
                                </View>
                                <Switch
                                    value={blockedApps}
                                    onValueChange={setBlockedApps}
                                    trackColor={{ false: '#ddd', true: '#1FA9A6' }}
                                    thumbColor={blockedApps ? '#fff' : '#f4f3f4'}
                                />
                            </View>
                        </View>
                    )}

                    {Object.keys(errors).length > 0 && !errors.fechaHora && (
                        <Text style={styles.errorHint}>* Completa los campos requeridos</Text>
                    )}

                    {/* ── Botones ── */}
                    <View style={styles.botones}>
                        {pasoActual > 1 ? (
                            <TouchableOpacity style={styles.btnSecundario} onPress={handleAtras}>
                                <Text style={styles.btnSecundarioText}>Atras</Text>
                            </TouchableOpacity>
                        ) : (
                            <TouchableOpacity style={styles.btnSecundario} onPress={() => navigation?.goBack()}>
                                <Text style={styles.btnSecundarioText}>Atras</Text>
                            </TouchableOpacity>
                        )}

                        {pasoActual < 3 ? (
                            <TouchableOpacity style={styles.btnPrimario} onPress={handleSiguiente}>
                                <Text style={styles.btnPrimarioText}>Siguiente</Text>
                                <Ionicons name="arrow-forward" size={16} color="#fff" />
                            </TouchableOpacity>
                        ) : (
                            <TouchableOpacity
                                style={styles.btnPrimario}
                                onPress={async () => {
                                    const ok = await handleGuardar();
                                    if (ok) navigation.goBack();
                                }}
                            >
                                <Text style={styles.btnPrimarioText}>Agregar</Text>
                                <Ionicons name="arrow-forward" size={16} color="#fff" />
                            </TouchableOpacity>
                        )}
                    </View>

                </View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({

    // ── Header blanco con sombra, separado unos cm del notch ──
    headerCard: {
        backgroundColor: '#fff',

        paddingHorizontal: 16,
        paddingTop: 10,
        paddingBottom: 20,

        marginBottom: 12,      // espacio entre header y scroll
    },
    topRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    backBtn: {
        padding: 4,
    },

    // ── Título ──
    headerTitulo: {
        fontSize: 30,
        fontWeight: '900',
        color: '#0D1B3E',
        lineHeight: 34,
    },
    headerSubtituloTeal: {
        fontSize: 30,
        fontWeight: '900',
        color: '#1FA9A6',
        lineHeight: 34,
        marginBottom: 2,
    },
    headerCaption: {
        fontSize: 12,
        color: '#888',
        fontStyle: 'italic',
        marginTop: 2,
    },

    // ── Card formulario ──
    card: {
        backgroundColor: '#fff',
        borderRadius: 18,
        padding: 20,
        shadowColor: '#0D4F5C',
        shadowOpacity: 0.06,
        shadowRadius: 12,
        elevation: 3,
    },

    // ── Stepper CENTRADO en el card ──
    stepsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',   // ← centrado horizontalmente
        marginBottom: 4,
    },
    stepItem: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    stepCircle: {
        width: 30,
        height: 30,
        borderRadius: 15,
        borderWidth: 2,
        borderColor: '#c0e4e6',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#E8FFFF',
    },
    stepCircleActivo: {
        borderColor: '#1FA9A6',
        backgroundColor: '#fff',
    },
    stepCircleHecho: {
        borderColor: '#1FA9A6',
        backgroundColor: '#1FA9A6',
    },
    stepNum: {
        fontSize: 12,
        color: '#aaa',
        fontWeight: '600',
    },
    stepNumActivo: {
        color: '#1FA9A6',
    },
    stepLinea: {
        width: 36,
        height: 2,
        backgroundColor: '#c0e4e6',
        marginHorizontal: 3,
    },
    stepLineaHecha: {
        backgroundColor: '#1FA9A6',
    },

    // ── Separador stepper / formulario ──
    separador: {
        height: 1,
        backgroundColor: '#e8f7f7',
        marginVertical: 14,
    },

    // ── Encabezado de sección ──
    seccionHeader: { marginBottom: 18 },
    seccionTitulo: { fontSize: 18, fontWeight: '700', lineHeight: 24 },
    seccionNegro: { color: '#0D1B3E' },
    seccionTeal: { color: '#1FA9A6' },
    seccionNaranja: { color: '#C85E02' },
    seccionSub: { fontSize: 12, color: '#888', marginTop: 2 },

    // ── Labels ──
    label: { color: '#1FA9A6', fontWeight: '600', marginBottom: 5, fontSize: 13 },
    labelNaranja: { color: '#C85E02', fontWeight: '600', marginBottom: 5, fontSize: 13 },

    // ── Inputs ──
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1.5,
        borderColor: '#d0eef0',
        borderRadius: 8,
        marginBottom: 14,
        backgroundColor: '#fff',
        minHeight: 42,
    },
    inputError: { borderColor: '#FF9E85', backgroundColor: '#FEF2F2' },
    input: {
        flex: 1,
        paddingLeft: 12,
        paddingRight: 10,
        paddingVertical: 9,
        fontSize: 14,
        color: '#333',
    },
    inputPickerText: {
        flex: 1,
        paddingLeft: 12,
        paddingVertical: 10,
        fontSize: 14,
        color: '#333',
    },
    errorInline: { color: '#EF4444', fontSize: 12, marginBottom: 10, marginTop: -8 },

    // ── Dos columnas ──
    rowDos: { flexDirection: 'row', gap: 10 },

    // ── Chips ──
    chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
    chip: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 14,
        paddingVertical: 7,
        borderRadius: 20,
        borderWidth: 1.5,
        borderColor: '#d0eef0',
        backgroundColor: '#fff',
    },
    chipActivo: { borderColor: '#1FA9A6', backgroundColor: '#e6f7f7' },
    chipText: { fontSize: 13, color: '#666' },
    chipTextActivo: { color: '#1FA9A6', fontWeight: '700' },
    chipInline: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: '#d0eef0',
        backgroundColor: '#f7fdfd',
    },
    chipInlineActivo: { borderColor: '#1FA9A6', backgroundColor: '#e6f7f7' },
    chipInlineText: { fontSize: 12, color: '#666' },
    chipInlineTextActivo: { color: '#1FA9A6', fontWeight: '700' },

    // ── Pomodoro ──
    pomoBox: {
        backgroundColor: '#F0FAFA',
        borderRadius: 12,
        padding: 14,
        marginTop: 4,
        borderWidth: 1,
        borderColor: '#B2E8E6',
        marginBottom: 14,
    },
    pomoTitle: { fontSize: 14, fontWeight: '600', color: '#0D1B3E', marginBottom: 10 },

    // ── Switch ──
    switchRow: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1.5,
        borderColor: '#d0eef0',
        borderRadius: 12,
        padding: 14,
        marginBottom: 14,
        backgroundColor: '#fff',
    },
    switchDesc: { fontSize: 12, color: '#aaa', marginTop: 2 },

    // ── Error ──
    errorHint: { color: '#EF4444', fontSize: 12, marginBottom: 10 },

    // ── Botones ──
    botones: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 12,
        gap: 12,
    },
    btnPrimario: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#C85E02',
        borderRadius: 10,
        paddingVertical: 13,
        gap: 6,
    },
    btnPrimarioText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },
    btnSecundario: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1.5,
        borderColor: '#1FA9A6',
        borderRadius: 10,
        paddingVertical: 13,
        gap: 6,
        backgroundColor: '#fff',
    },
    btnSecundarioText: { color: '#1FA9A6', fontWeight: '600', fontSize: 15 },
});