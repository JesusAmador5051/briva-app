import React, { useEffect, useMemo, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Actividad } from '../../types/actividades.types';
import { CATEGORIA_LABEL } from '../actividad/constants/actividades.cons';
import { manualUnlockFn } from '../../api/verification.api';
import { useConfigStore } from '../../store/configStore';
import { CommonActions } from '@react-navigation/native';
import { updateActividad } from '../../api/actividades';
import InfoTooltip from '../actividad/components/infotooltip';
import { confirmarCancelarVerificacion } from './confirmarCancelarVerificacion';
const MODO_INFO: Record<string, string> = {
    flexible: 'Sin restricciones estrictas. Puedes omitir la verificación con el desbloqueo manual, sin espera.',
    normal: 'Balance entre flexibilidad y disciplina. Omitir la verificación te hace esperar 5 minutos y la actividad no suma XP.',
    strict: 'Cumplimiento estricto: se piden foto y preguntas en todas las actividades. Omitir la verificación te hace esperar 10 minutos y no suma XP.',
};

// Helper para formatear duración idéntico al HomeScreen
const duracionLabel = (minutos: number): string => {
    if (minutos < 60) return `${minutos}min`;
    const h = Math.floor(minutos / 60);
    const m = minutos % 60;
    return m === 0 ? `${h}h` : `${h}h ${m}min`;
};

export default function VerificationSummaryScreen({ route, navigation }: any) {
    const insets = useSafeAreaInsets();
    const cancelarVerificacion = () => confirmarCancelarVerificacion(() =>
        navigation.navigate('Tabs', { screen: 'Home' }));
    const { actividad }: { actividad: Actividad } = route.params;

    const [isLoading, setIsLoading] = useState(false);
    const config = useConfigStore((state) => state.config);

    useEffect(() => {
        if (route.params?.autoStartTimer) {
            // 1. Limpiamos el parámetro inmediatamente en la ruta.
            // Esto evita que al regresar del Timer con goBack() el efecto se vuelva a disparar.
            navigation.setParams({ autoStartTimer: undefined });

            // 2. Abrimos la pantalla del Timer encima de este Sumario
            navigation.navigate('Timer', { actividad });
        }
    }, [route.params?.autoStartTimer, actividad, navigation]);

    // Generamos dinámicamente la lista de pasos según la configuración de la actividad
    const pasos = useMemo(() => {
        const list = [];
        if (actividad.verificationMethod === 'photo' || actividad.verificationMethod === 'both') {
            list.push({
                id: 'photo',
                titulo: 'Verificación por foto',
                descripcion: 'Toma una foto de evidencia de la actividad',
                icon: 'image' as const,
            });
        }
        if (actividad.verificationMethod === 'questions' || actividad.verificationMethod === 'both') {
            list.push({
                id: 'questions',
                titulo: 'Preguntas con IA',
                descripcion: 'Responde 3 preguntas sobre la actividad.',
                icon: 'help' as const,
            });
        }
        return list;
    }, [actividad.verificationMethod]);

    const handleComenzar = () => {
        if (pasos[0]?.id === 'photo') {
            navigation.navigate('VerificationPhoto', { actividad });
        } else if (pasos[0]?.id === 'questions') {
            navigation.navigate('VerificationQuestions', { actividad });
        }
    };

    const executeManualUnlock = async () => {
        const mode = config?.routineMode || 'normal';

        if (mode === 'strict' || mode === 'normal') {
            navigation.navigate('VerificationPenalty', { actividad });
            return; 
        }
        
        try {
            setIsLoading(true);
            const response = await manualUnlockFn(actividad.id);
            
            Alert.alert(
                'Desbloqueo Aplicado',
                response.message,
                [
                    { 
                        text: 'Entendido', 
                        onPress: () => {
                            navigation.dispatch(
                                CommonActions.reset({
                                    index: 0,
                                    routes: [
                                        { 
                                            name: 'Tabs', 
                                            params: { screen: 'Home' } 
                                        }
                                    ],
                                })
                            );
                        }
                    }
                ]
            );
        } catch (error: any) {
            Alert.alert(
                'Error',
                error.response?.data?.message || 'No se pudo aplicar el desbloqueo manual en este momento.'
            );
        } finally {
            setIsLoading(false);
        }
    };

    const handleDesbloqueoManual = () => {
        Alert.alert(
            '⚠️ Desbloqueo Manual',
            '¿Estás seguro de querer omitir la verificación? Dependiendo de tu nivel de exigencia perderás los XP generados o la actividad se marcará como no completada.',
            [
                { text: 'Cancelar', style: 'cancel' },
                { 
                    text: 'Sí, Omitir', 
                    style: 'destructive', 
                    onPress: executeManualUnlock 
                }
            ]
        );
    };

    const handleIniciarTimerOpcional = async () => {
    // 1. Mandamos SOLO la configuración del Pomodoro (sin el 'status')
    const payloadApi = {
        timerType: 'pomodoro',
        pomodoroConfig: {
            workMinutes: 25,
            shortBreakMinutes: 5,
            longBreakMinutes: 15,
            cyclesBeforeLongBreak: 4,
        }
    };

    try {
        setIsLoading(true);

        // 2. Ahora el backend lo aceptará sin quejarse
        await updateActividad(actividad.id, payloadApi as any);

        // 3. Navegamos pasando toda la info que la pantalla Timer necesita
        navigation.navigate('Timer', {
            actividad: {
                ...actividad,
                status: 'in_progress', // Lo inyectamos solo en el frontend
                timerType: 'pomodoro',
                pomodoroConfig: {
                    workDuration: 25,       // Frontend
                    shortBreakDuration: 5,  // Frontend
                    longBreakDuration: 15,  // Frontend
                    cyclesBeforeLongBreak: 4,
                    workMinutes: 25,        // Backend/Tipos
                    shortBreakMinutes: 5,   // Backend/Tipos
                    longBreakMinutes: 15,   // Backend/Tipos
                }
            }
        });

    } catch (error: any) {
        const errorData = error.response?.data?.message;
        const mensajeSeguro = Array.isArray(errorData) 
            ? errorData.join(', ') 
            : (errorData || 'No se pudo registrar el Pomodoro.');
            
        Alert.alert('Error', mensajeSeguro);
    } finally {
        setIsLoading(false);
    }
};

    return (
        <View style={styles.container}>
            {/* ── Header Teal ── */}
            <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
                <TouchableOpacity 
                    style={styles.backBtn} 
                    onPress={cancelarVerificacion}
                >
                    <Ionicons name="arrow-back" size={24} color="#fff" />
                </TouchableOpacity>

                <View style={styles.headerRow}>
                    <View style={styles.headerTextContainer}>
                        <Text style={styles.headerSubtitle}>Completar actividad</Text>
                        <Text style={styles.headerTitle}>{actividad.title.toUpperCase()}</Text>

                        {/* Metadatos en texto plano */}
                        <View style={styles.infoRow}>
                            <Text style={styles.infoText}>{duracionLabel(actividad.estimatedDuration)}</Text>
                            <Text style={styles.infoText}>{CATEGORIA_LABEL[actividad.category]}</Text>
                            <Text style={styles.infoText}>
                                {actividad.verificationMethod === 'both' ? 'Foto + Preguntas' : 
                                 actividad.verificationMethod === 'photo' ? 'Foto' : 'Preguntas'}
                            </Text>
                        </View>

                        {/* Badge de Modo Estricto */}
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                            <View style={styles.modoEstrictoBadge}>
                            <Text style={styles.modoEstrictoText}>
                                Modo {actividad.routineMode === 'strict' ? 'Estricto' : 
                                      actividad.routineMode === 'normal' ? 'Normal' : 'Flexible'}
                            </Text>
                        </View>
                            <InfoTooltip
                                titulo={`Modo ${actividad.routineMode === 'strict' ? 'Estricto' : actividad.routineMode === 'normal' ? 'Normal' : 'Flexible'}`}
                                descripcion={MODO_INFO[actividad.routineMode] ?? MODO_INFO.normal}
                                color="#fff"
                            />
                        </View>
                    </View>

                    {/* Placeholder para la ilustración */}
                    <View style={styles.headerIllustration}>
                        <Ionicons name="body" size={70} color="#fff" style={{ opacity: 0.9 }} />
                    </View>
                </View>
            </View>

            {/* ── Cuerpo / Lista de Pasos ── */}
            <ScrollView 
                style={styles.content}
                contentContainerStyle={styles.contentContext}
                showsVerticalScrollIndicator={false}
            >
                {pasos.map((paso, index) => {
                    const isFirst = index === 0;
                    return (
                        <View key={paso.id} style={[styles.card, isFirst ? styles.cardActive : styles.cardInactive]}>
                            {/* Número del paso */}
                            <View style={styles.numeroCirculo}>
                                <Text style={styles.numeroText}>{index + 1}</Text>
                            </View>
                            
                            {/* Textos informativos */}
                            <View style={styles.pasoInfo}>
                                <Text style={styles.pasoTitulo}>{paso.titulo}</Text>
                                <Text style={styles.pasoDesc}>{paso.descripcion}</Text>
                            </View>

                            {/* Icono del tipo de paso */}
                            <Ionicons name={paso.icon} size={36} color="#1E293B" />
                        </View>
                    );
                })}

                {(!actividad.timerType || actividad.timerType === 'none') && (
                    <>
                        {/* Separador del Pomodoro */}
                        <View style={styles.dividerContainer}>
                            <View style={styles.dividerLine} />
                            <Text style={[styles.dividerText, { marginRight: 6 }]}>¿Necesitas más control? Activa el Pomodoro.</Text>
                            <InfoTooltip
                                titulo="Pomodoro"
                                descripcion="Alterna bloques de trabajo (25 min) con descansos cortos (5 min). Tras 4 ciclos hay un descanso largo. Ayuda a mantener la concentración."
                                style={{ marginRight: 12 }}
                            />
                            <View style={styles.dividerLine} />
                        </View>

                        {/* Tarjeta de Timer Funcional */}
                        <TouchableOpacity 
                            style={[styles.card, styles.cardInactive]}
                            onPress={handleIniciarTimerOpcional}
                            activeOpacity={0.7}
                        >
                            <View style={styles.numeroCirculo}>
                                <Text style={styles.numeroText}>+XP</Text>
                            </View>
                            
                            <View style={styles.pasoInfo}>
                                <Text style={styles.pasoTitulo}>Utilizar Timer</Text>
                                <Text style={styles.pasoDesc}>Utiliza un pomodoro o timer simple para ayudarte</Text>
                            </View>

                            <Ionicons name="time-outline" size={36} color="#1FA9A6" />
                        </TouchableOpacity>
                    </>
                )}
            </ScrollView>

            {/* ── Botones de Acción Inferiores ── */}
            <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
                <TouchableOpacity style={styles.btnComenzar} onPress={handleComenzar}>
                    <Text style={styles.btnComenzarText}>Comenzar verificación</Text>
                </TouchableOpacity>
                <View style={styles.accionesSecundarias}>
                    <TouchableOpacity accessibilityRole="button" style={styles.btnCancelar} onPress={cancelarVerificacion}>
                        <Text style={styles.btnCancelarTexto}>Cancelar</Text>
                    </TouchableOpacity>
                    <View style={styles.btnDesbloqueo}>
                        <TouchableOpacity accessibilityRole="button" onPress={handleDesbloqueoManual}>
                            <Text style={styles.btnDesbloqueoText}>Desbloqueo manual</Text>
                        </TouchableOpacity>
                        <InfoTooltip
                            titulo="Desbloqueo manual"
                            descripcion="Te deja omitir la verificación. Según tu modo de rutina esperarás unos minutos con las apps bloqueadas y la actividad no sumará XP."
                            color="#fff"
                            size={16}
                        />
                    </View>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F3F4F6',
    },
    header: {
        backgroundColor: '#1FA9A6',
        paddingHorizontal: 24,
        paddingBottom: 28,
        borderBottomLeftRadius: 16,
        borderBottomRightRadius: 16,
    },
    backBtn: {
        width: 40,
        height: 40,
        marginBottom: 8,
        justifyContent: 'center',
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
    },
    headerTextContainer: {
        flex: 1,
        paddingRight: 10,
    },
    headerSubtitle: {
        fontSize: 15,
        color: '#fff',
        fontWeight: '600',
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: '900',
        color: '#fff',
        marginTop: 4,
        marginBottom: 8,
    },
    infoRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
        marginBottom: 12,
    },
    infoText: {
        color: '#fff',
        fontSize: 13,
        fontWeight: '500',
    },
    headerIllustration: {
        width: 70,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: -10,
    },
    modoEstrictoBadge: {
        alignSelf: 'flex-start',
        backgroundColor: '#80D8D6',
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 16,
    },
    modoEstrictoText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '700',
    },
    content: {
        flex: 1,
    },
    contentContext: {
        padding: 20,
    },
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        borderRadius: 24,
        borderWidth: 1,
        marginBottom: 16,
    },
    cardActive: {
        backgroundColor: '#E6F7F7',
        borderColor: '#1FA9A6',
    },
    cardInactive: {
        backgroundColor: '#FFFFFF',
        borderColor: '#CBD5E1',
    },
    numeroCirculo: {
        width: 42,
        height: 42,
        borderRadius: 21,
        backgroundColor: '#1FA9A6',
        alignItems: 'center',
        justifyContent: 'center',
    },
    numeroText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: '800',
    },
    pasoInfo: {
        flex: 1,
        marginLeft: 16,
        paddingRight: 8,
    },
    pasoTitulo: {
        fontSize: 16,
        fontWeight: '700',
        color: '#1E293B',
    },
    pasoDesc: {
        fontSize: 13,
        color: '#64748B',
        marginTop: 4,
        lineHeight: 18,
    },
    dividerContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 4,
        marginBottom: 20,
    },
    dividerLine: {
        flex: 1,
        height: 4,
        backgroundColor: '#CBD5E1',
        borderRadius: 2,
    },
    dividerText: {
        marginHorizontal: 12,
        fontSize: 12,
        color: '#94A3B8',
        fontWeight: '600',
    },
    footer: {
        paddingHorizontal: 20,
        gap: 12,
        backgroundColor: '#F3F4F6',
    },
    btnComenzar: {
        backgroundColor: '#CC5E00',
        borderRadius: 12,
        paddingVertical: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    btnComenzarText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '700',
    },
    accionesSecundarias: { flexDirection: 'row', gap: 8 },
    btnCancelar: { flex: 1, minHeight: 44, borderRadius: 10, borderWidth: 1, borderColor: '#B91C1C', alignItems: 'center', justifyContent: 'center', padding: 8 },
    btnCancelarTexto: { color: '#B91C1C', fontSize: 13, fontWeight: '700' },
    btnDesbloqueo: {
        flex: 2,
        flexDirection: 'row',
        gap: 6,
        backgroundColor: '#1FA9A6',
        borderRadius: 10,
        paddingHorizontal: 10,
        paddingVertical: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    btnDesbloqueoText: {
        color: '#fff',
        fontSize: 13,
        fontWeight: '700',
    },
});
