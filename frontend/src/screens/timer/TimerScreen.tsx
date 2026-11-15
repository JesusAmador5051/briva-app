import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { useState } from 'react';
import ActividadCompletadaModal from '../../components/ActividadCompletadaModal';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTimer } from './useTimer';
import { Actividad } from '../../types/actividades.types';
import { completarSinVerificacionFn } from '../../api/verification.api';

const FASE_LABEL: Record<string, string> = {
    work:        'Trabajando',
    short_break: 'Descanso corto',
    long_break:  'Descanso largo',
};

const FASE_COLOR: Record<string, string> = {
    work:        '#1FA9A6',
    short_break: '#F59E0B',
    long_break:  '#8B5CF6',
};

export default function TimerScreen({ navigation, route }: any) {

    const actividad: Actividad = route.params.actividad;
    const [mostrarActividadCompletada, setMostrarActividadCompletada] = useState(false);
    
    const insets = useSafeAreaInsets();
    const {
        sesion, segundos, loading, consultando, errorEstado, cargarEstado,
        corriendo, pausado, finalizado, sinIniciar,
        formatearTiempo, segundosFase,
        iniciar, pausar, reanudar, finalizar,
        saltarFase,
    } = useTimer(actividad);

    const esPomodoro = actividad.timerType === 'pomodoro';
    const faseActual = sesion?.currentPhase ?? 'work';
    const colorFase  = FASE_COLOR[faseActual] ?? '#1FA9A6';
    const totalCiclos = sesion?.pomodoroConfig?.cyclesBeforeLongBreak ?? actividad.pomodoroConfig?.cyclesBeforeLongBreak ?? 4;

    const handleFinalizar = async () => {
        const ok = await finalizar();
        if (!ok) return;

        // Si la actividad no requiere verificación, la completamos directamente
        if (actividad.verificationMethod === 'none') {
            try {
                await completarSinVerificacionFn(actividad.id);
                setMostrarActividadCompletada(true);
            } catch {
                // Si ya estaba completada o falla, no bloqueamos la navegación
            }
        }

    };

    return (
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)' }}>
            {mostrarActividadCompletada && (
                <ActividadCompletadaModal resultado={null} onContinuar={() => {
                    setMostrarActividadCompletada(false);
                    navigation.goBack();
                }} />
            )}
            <View style={{ height: insets.top, backgroundColor: 'transparent' }} />
    
            <View style={styles.modalWrapper}>
    
                <View style={styles.header}>
                    <TouchableOpacity accessibilityLabel="Cerrar temporizador" disabled={loading} onPress={() => navigation.goBack()} style={styles.backBtn}>
                        <Ionicons name="arrow-back" size={24} color="#fff" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitulo}>
                        {esPomodoro ? 'Timer - Pomodoro' : 'Timer - Simple'}
                    </Text>
                    <View style={{ width: 32 }} />
                </View>
    
                <Text style={styles.subtitulo} numberOfLines={1}>
                    {actividad.title}
                </Text>
    
                <View style={styles.card}>
                    <Text style={styles.estadoSesion}>
                        {consultando ? 'Consultando estado…' : errorEstado ? 'No se pudo consultar el estado' :
                            corriendo ? 'Corriendo' : pausado ? 'Pausado' : finalizado ? 'Finalizado' : 'Sin iniciar'}
                    </Text>
                    {errorEstado && (
                        <TouchableOpacity onPress={cargarEstado} accessibilityRole="button">
                            <Text style={styles.estadoSesion}>Reintentar</Text>
                        </TouchableOpacity>
                    )}
    
                    <Image
                        source={require('../../../assets/stickWork.png')}
                        style={styles.mascota}
                        resizeMode="contain"
                    />
    
                    <Text style={styles.reloj}>
                        {esPomodoro && (corriendo || pausado)
                            ? formatearTiempo(segundosFase())
                            : formatearTiempo(segundos)
                        }
                    </Text>
    
                    {esPomodoro && sesion?.currentPhase && (
                        <Text style={[styles.faseLabel, { color: colorFase }]}>
                            {FASE_LABEL[faseActual]}
                        </Text>
                    )}
    
                    {esPomodoro && (
                        <View style={styles.ciclosRow}>
                            {Array.from({ length: totalCiclos }).map((_, i) => {
                                const completado = i < (sesion?.completedCycles ?? 0);
                                const actual     = i === (sesion?.completedCycles ?? 0) && corriendo;
                                return (
                                    <View key={i} style={styles.cicloItem}>
                                        <View style={[
                                            styles.cicloCirculo,
                                            completado && styles.cicloCompletado,
                                            actual     && styles.cicloActual,
                                        ]}>
                                            {completado
                                                ? <Ionicons name="checkmark" size={14} color="#fff" />
                                                : actual
                                                    ? <View style={styles.cicloActualDot} />
                                                    : null
                                            }
                                        </View>
                                        <Text style={styles.cicloNum}>{i + 1}</Text>
                                    </View>
                                );
                            })}
                        </View>
                    )}
    
                    <View style={styles.controlesRow}>
    
                        {sinIniciar && (
                            <TouchableOpacity
                                style={[styles.btnGrande, { backgroundColor: '#1FA9A6' }, loading && { opacity: 0.6 }]}
                                onPress={iniciar}
                                disabled={loading}
                            >
                                <Ionicons name="play" size={28} color="#fff" />
                            </TouchableOpacity>
                        )}
    
                        {corriendo && (
                            <>
                                <TouchableOpacity
                                    style={[styles.btnRedondo, { backgroundColor: '#C85E02' }, loading && { opacity: 0.6 }]}
                                    accessibilityLabel="Finalizar temporizador"
                                    onPress={handleFinalizar}
                                    disabled={loading}
                                >
                                    <Ionicons name="stop" size={22} color="#fff" />
                                </TouchableOpacity>
    
                                <TouchableOpacity
                                    style={[styles.btnGrande, { backgroundColor: '#1FA9A6' }, loading && { opacity: 0.6 }]}
                                    onPress={pausar}
                                    disabled={loading}
                                >
                                    <Ionicons name="pause" size={28} color="#fff" />
                                </TouchableOpacity>
    
                                {esPomodoro && (
                                    <TouchableOpacity
                                        style={[styles.btnRedondo, { backgroundColor: '#888' }, loading && { opacity: 0.6 }]}
                                        onPress={saltarFase}
                                        disabled={loading}
                                    >
                                        <Ionicons name="play-skip-forward" size={20} color="#fff" />
                                    </TouchableOpacity>
                                )}
                            </>
                        )}
    
                        {pausado && (
                            <>
                                <TouchableOpacity
                                    style={[styles.btnRedondo, { backgroundColor: '#C85E02' }, loading && { opacity: 0.6 }]}
                                    accessibilityLabel="Finalizar temporizador"
                                    onPress={handleFinalizar}
                                    disabled={loading}
                                >
                                    <Ionicons name="stop" size={22} color="#fff" />
                                </TouchableOpacity>
    
                                <TouchableOpacity
                                    style={[styles.btnGrande, { backgroundColor: '#1FA9A6' }, loading && { opacity: 0.6 }]}
                                    onPress={reanudar}
                                    disabled={loading}
                                >
                                    <Ionicons name="play" size={28} color="#fff" />
                                </TouchableOpacity>
                            </>
                        )}
                    </View>
    
                    {(corriendo || pausado) && (
                        <View style={[styles.accionesSesion, loading && { opacity: 0.6 }]}>
                            <TouchableOpacity accessibilityRole="button" style={styles.btnFinalizarSesion}
                                onPress={handleFinalizar} disabled={loading}>
                                <Text style={styles.btnContinuarText}>Finalizar</Text>
                            </TouchableOpacity>
                            <TouchableOpacity accessibilityRole="button" style={[styles.btnFinalizarSesion, styles.btnGuardar]}
                                onPress={() => navigation.goBack()} disabled={loading}>
                                <Text style={styles.btnContinuarText}>Guardar</Text>
                            </TouchableOpacity>
                        </View>
                    )}
    
                    {finalizado && (
                        <View style={styles.finalizadoBox}>
                            <Ionicons name="checkmark-circle" size={48} color="#16A34A" />
                            <Text style={styles.finalizadoText}>¡Sesión completada!</Text>
                            <Text style={styles.finalizadoSub}>
                                Tiempo trabajado: {formatearTiempo(sesion?.accumulatedSeconds ?? 0)}
                            </Text>
                            <TouchableOpacity
                                style={[styles.btnContinuar, { marginTop: 8 }]}
                                disabled={loading}
                                onPress={() => navigation.goBack()}
                            >
                                <Text style={styles.btnContinuarText}>Volver</Text>
                            </TouchableOpacity>
                        </View>
                    )}
    
                </View>
    
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    accionesSesion: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 10 },
    btnFinalizarSesion: { backgroundColor: '#C85E02', borderRadius: 10, paddingHorizontal: 16, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
    btnGuardar: { backgroundColor: '#1FA9A6' },
    estadoSesion: { color: '#0F766E', fontWeight: '700', textAlign: 'center', paddingVertical: 6 },
    modalWrapper: {
        marginTop:60,
        marginHorizontal: 16,
        marginVertical: 24,
        backgroundColor: '#E8FFFF',
        borderRadius: 24,
        overflow: 'hidden',       
        shadowColor: '#000',
        shadowOpacity: 0.3,
        shadowRadius: 20,
        elevation: 12,
    },
    header: {
        backgroundColor: '#1FA9A6',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 14,
    },
    backBtn: {
        padding: 4,
    },
    headerTitulo: {
        fontSize: 18,
        fontWeight: '800',
        color: '#fff',
    },
    subtitulo: {
        fontSize: 13,
        color: '#555',
        textAlign: 'center',
        marginTop: 12,
        marginBottom: 8,
        paddingHorizontal: 24,
        fontStyle: 'italic',
    },
    card: {
        
        backgroundColor: '#fff',
        borderRadius: 24,
        margin: 16,
        padding: 24,
        alignItems: 'center',
        shadowColor: '#0D4F5C',
        shadowOpacity: 0.08,
        shadowRadius: 12,
        elevation: 4,
    },
    mascota: {
        width: 120,
        height: 120,
        marginBottom: 8,
    },
    reloj: {
        fontSize: 72,
        fontWeight: '900',
        color: '#0D1B3E',
        letterSpacing: 2,
        marginBottom: 4,
    },
    faseLabel: {
        fontSize: 16,
        fontWeight: '700',
        marginBottom: 16,
        fontStyle: 'italic',
    },
    ciclosRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',        
        justifyContent: 'center',
        gap: 12,
        marginBottom: 24,
    },
    cicloItem: {
        alignItems: 'center',
        gap: 4,
    },
    cicloCirculo: {
        width: 32,
        height: 32,
        borderRadius: 16,
        borderWidth: 2,
        borderColor: '#d0eef0',
        backgroundColor: '#f0fafa',
        alignItems: 'center',
        justifyContent: 'center',
    },
    cicloCompletado: {
        backgroundColor: '#1FA9A6',
        borderColor: '#1FA9A6',
    },
    cicloActual: {
        borderColor: '#1FA9A6',
        backgroundColor: '#fff',
    },
    cicloActualDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: '#1FA9A6',
    },
    cicloNum: {
        fontSize: 11,
        color: '#888',
        fontWeight: '600',
    },
    controlesRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 16,
        marginBottom: 24,
    },
    btnGrande: {
        width: 64,
        height: 64,
        borderRadius: 32,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOpacity: 0.15,
        shadowRadius: 6,
        elevation: 4,
    },
    btnRedondo: {
        width: 48,
        height: 48,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    btnContinuar: {
        width: '100%',
        backgroundColor: '#C85E02',
        borderRadius: 14,
        paddingVertical: 16,
        alignItems: 'center',
    },
    btnContinuarText: {
        color: '#fff',
        fontWeight: '800',
        fontSize: 16,
    },
    finalizadoBox: {
        alignItems: 'center',
        gap: 8,
        width: '100%',
    },
    finalizadoText: {
        fontSize: 20,
        fontWeight: '800',
        color: '#16A34A',
    },
    finalizadoSub: {
        fontSize: 14,
        color: '#888',
        marginBottom: 8,
    },
});
