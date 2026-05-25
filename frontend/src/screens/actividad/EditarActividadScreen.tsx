import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    ScrollView,
    Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useState } from 'react';
import { validarFechaHora } from './utils/fecha';
import { Actividad } from '../../types/actividades.types';
import { useActividadForm } from './useActividadForm';
import { CATEGORIAS, PRIORIDADES, TIMER_TYPES, VERIFICACIONES } from './constants/actividades.cons';

export default function EditarActividadScreen({ navigation, route }: any) {
    const actividad: Actividad = route.params.actividad;
    const insets = useSafeAreaInsets();
    const [mostrarFecha, setMostrarFecha] = useState(false);
    const [mostrarHora, setMostrarHora] = useState(false);

    const {
        pasoActual, errors,
        isStrict,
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
    } = useActividadForm(actividad);

    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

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
            <View style={{ height: insets.top, backgroundColor: '#FFFF' }} />

            <View style={styles.headerCard}>
                <View style={styles.topRow}>
                    <TouchableOpacity
                        onPress={() => pasoActual > 1 ? handleAtras() : navigation?.goBack()}
                        style={styles.backBtn}
                    >
                        <Ionicons name="arrow-back" size={24} color="#1FA9A6" />
                    </TouchableOpacity>
                    <View style={{ marginLeft: 12 }}>
                        <Text style={styles.headerTitulo}>Editar</Text>
                        <Text style={styles.headerSubtituloTeal}>actividad</Text>
                        <Text style={styles.headerCaption}>Modifica los campos que necesites</Text>
                    </View>
                </View>
            </View>

            <ScrollView
                style={{ flex: 1, backgroundColor: '#E8FFFF' }}
                contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
                keyboardShouldPersistTaps="always"
            >
                <View style={styles.card}>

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

                    <View style={styles.separador} />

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

                    {pasoActual === 1 && (
                        <View>
                            <Text style={styles.label}>Nombre</Text>
                            <View style={[styles.inputWrapper, errors.titulo && styles.inputError]}>
                                <TextInput
                                    style={styles.input}
                                    value={titulo}
                                    onChangeText={setTitulo}
                                    placeholderTextColor="#bbb"
                                />
                            </View>
                            <Text style={{ fontSize: 11, color: titulo.length > 60 ? '#EF4444' : '#aaa', textAlign: 'right', marginTop: -10, marginBottom: 10 }}>
                                {titulo.length}/60
                            </Text>
                            {errors.tituloCorto && (
                                <Text style={styles.errorInline}>⚠️ El nombre debe tener al menos 3 caracteres</Text>
                            )}
                            {errors.tituloLargo && (
                                <Text style={styles.errorInline}>⚠️ El nombre no puede tener más de 60 caracteres</Text>
                            )}

                            <Text style={styles.label}>Descripción</Text>
                            <View style={[styles.inputWrapper, errors.descripcionLarga && styles.inputError]}>
                                <TextInput
                                    style={[styles.input, { height: 90, textAlignVertical: 'top' }]}
                                    value={descripcion}
                                    onChangeText={setDescripcion}
                                    placeholder=""
                                    placeholderTextColor="#bbb"
                                    multiline
                                />
                            </View>
                            {errors.descripcionLarga && (
                                <Text style={styles.errorInline}>⚠️ La descripción no puede tener más de 200 caracteres</Text>
                            )}
                            <Text style={{ fontSize: 11, color: descripcion.length > 200 ? '#EF4444' : '#aaa', textAlign: 'right', marginTop: -10, marginBottom: 10 }}>
                                {descripcion.length}/200
                            </Text>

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
                                                <Ionicons name={c.icon} size={14} color={categoria === c.value ? '#1FA9A6' : '#666'} />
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

                            {/* Banner informativo solo en modo strict */}
                            {isStrict && (
                                <View style={styles.strictBanner}>
                                    <Ionicons name="lock-closed" size={14} color="#993C1D" />
                                    <Text style={styles.strictBannerText}>
                                        Modo estricto: se requiere foto + preguntas en todas las actividades.
                                    </Text>
                                </View>
                            )}

                            <View style={styles.chipRow}>
                                {VERIFICACIONES.map((v) => {
                                    const esSeleccionado = verificacion === v.value;
                                    const bloqueado = isStrict && v.value !== 'both';
                                    return (
                                        <TouchableOpacity
                                            key={v.value}
                                            onPress={() => { if (!bloqueado) setVerificacion(v.value); }}
                                            style={[
                                                styles.chip,
                                                esSeleccionado && !bloqueado && styles.chipActivo,
                                                esSeleccionado && isStrict && styles.chipStrictActivo,
                                                bloqueado && styles.chipBloqueado,
                                            ]}
                                            activeOpacity={bloqueado ? 1 : 0.7}
                                        >
                                            {isStrict && v.value === 'both' && (
                                                <Ionicons name="lock-closed" size={12} color="#993C1D" style={{ marginRight: 4 }} />
                                            )}
                                            <Text style={[
                                                styles.chipText,
                                                esSeleccionado && !bloqueado && styles.chipTextActivo,
                                                esSeleccionado && isStrict && styles.chipTextStrict,
                                                bloqueado && styles.chipTextBloqueado,
                                            ]}>
                                                {v.label}
                                            </Text>
                                        </TouchableOpacity>
                                    );
                                })}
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

                    <View style={styles.botones}>
                        <TouchableOpacity
                            style={styles.btnSecundario}
                            onPress={() => pasoActual > 1 ? handleAtras() : navigation?.goBack()}
                        >
                            <Text style={styles.btnSecundarioText}>Atrás</Text>
                        </TouchableOpacity>

                        {pasoActual < 3 ? (
                            <TouchableOpacity style={styles.btnPrimario} onPress={handleSiguiente}>
                                <Text style={styles.btnPrimarioText}>Siguiente</Text>
                                <Ionicons name="arrow-forward" size={16} color="#fff" />
                            </TouchableOpacity>
                        ) : (
                            <TouchableOpacity
                                style={styles.btnPrimario}
                                onPress={async () => {
                                    const actualizada = await handleGuardar();
                                    if (actualizada) {
                                        navigation.navigate({
                                            name: 'HomeMain',
                                            params: { actividadActualizada: actualizada },
                                            merge: true,
                                        });
                                    }
                                }}
                            >
                                <Text style={styles.btnPrimarioText}>Guardar</Text>
                                <Ionicons name="checkmark" size={16} color="#fff" />
                            </TouchableOpacity>
                        )}
                    </View>

                </View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    headerCard: {
        backgroundColor: '#fff',
        paddingHorizontal: 16,
        paddingTop: 10,
        paddingBottom: 20,
        marginBottom: 12,
    },
    topRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    backBtn: {
        padding: 4,
    },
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
    card: {
        backgroundColor: '#fff',
        borderRadius: 18,
        padding: 20,
        shadowColor: '#0D4F5C',
        shadowOpacity: 0.06,
        shadowRadius: 12,
        elevation: 3,
    },
    stepsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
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
    separador: {
        height: 1,
        backgroundColor: '#e8f7f7',
        marginVertical: 14,
    },
    seccionHeader: { marginBottom: 18 },
    seccionTitulo: { fontSize: 18, fontWeight: '700', lineHeight: 24 },
    seccionNegro: { color: '#0D1B3E' },
    seccionTeal: { color: '#1FA9A6' },
    seccionNaranja: { color: '#C85E02' },
    seccionSub: { fontSize: 12, color: '#888', marginTop: 2 },
    label: { color: '#1FA9A6', fontWeight: '600', marginBottom: 5, fontSize: 13 },
    labelNaranja: { color: '#C85E02', fontWeight: '600', marginBottom: 5, fontSize: 13 },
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
    rowDos: { flexDirection: 'row', gap: 10 },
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
    chipStrictActivo: { borderColor: '#993C1D', backgroundColor: '#FAECE7' },
    chipBloqueado: { borderColor: '#e0e0e0', backgroundColor: '#f5f5f5', opacity: 0.5 },
    chipText: { fontSize: 13, color: '#666' },
    chipTextActivo: { color: '#1FA9A6', fontWeight: '700' },
    chipTextStrict: { color: '#993C1D', fontWeight: '700' },
    chipTextBloqueado: { color: '#bbb' },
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

    // Banner modo strict
    strictBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: '#FAECE7',
        borderWidth: 1,
        borderColor: '#F0997B',
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 8,
        marginBottom: 10,
    },
    strictBannerText: {
        fontSize: 12,
        color: '#712B13',
        flex: 1,
    },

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
    errorHint: { color: '#EF4444', fontSize: 12, marginBottom: 10 },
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