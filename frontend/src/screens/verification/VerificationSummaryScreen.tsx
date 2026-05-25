import React, { useMemo, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    SafeAreaView,
    ActivityIndicator,
    Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Actividad } from '../../types/actividades.types';
import { CATEGORIA_LABEL } from '../actividad/constants/actividades.cons';
import { manualUnlockFn } from '../../api/verification.api';
import { useConfigStore } from '../../store/configStore';
import { CommonActions } from '@react-navigation/native';

// Helper para formatear duración idéntico al HomeScreen
const duracionLabel = (minutos: number): string => {
    if (minutos < 60) return `${minutos}min`;
    const h = Math.floor(minutos / 60);
    const m = minutos % 60;
    return m === 0 ? `${h}h` : `${h}h ${m}min`;
};

export default function VerificationSummaryScreen({ route, navigation }: any) {
    const insets = useSafeAreaInsets();
    const { actividad }: { actividad: Actividad } = route.params;

    const [isLoading, setIsLoading] = useState(false);

    const config = useConfigStore((state) => state.config);

    // Generamos dinámicamente la lista de pasos según la configuración de la actividad
    const pasos = useMemo(() => {
        const list = [];
        if (actividad.verificationMethod === 'photo' || actividad.verificationMethod === 'both') {
            list.push({
                id: 'photo',
                titulo: 'Verificación por foto',
                descripcion: 'Toma una foto de evidencia de la actividad',
                icon: 'image-outline' as const,
            });
        }
        if (actividad.verificationMethod === 'questions' || actividad.verificationMethod === 'both') {
            list.push({
                id: 'questions',
                titulo: 'Preguntas con IA',
                descripcion: 'Responde preguntas sobre la actividad',
                icon: 'help-circle-outline' as const,
            });
        }
        return list;
    }, [actividad.verificationMethod]);

    const handleComenzar = () => {
        // Enrutamiento inteligente según el primer paso requerido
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
            
            // Mostramos el mensaje que viene desde el backend (depende del RoutineMode)
            Alert.alert(
                'Desbloqueo Aplicado',
                response.message,
                [
                    { 
                        text: 'Entendido', 
                        // Tras confirmar, lo enviamos al HomeStack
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

    return (
        <View style={styles.container}>
            {/* ── Header Teal ── */}
            <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
                <TouchableOpacity 
                    style={styles.backBtn} 
                    onPress={() => navigation.goBack()}
                >
                    <Ionicons name="arrow-back" size={24} color="#fff" />
                </TouchableOpacity>

                <Text style={styles.headerSubtitle}>Completar actividad</Text>
                <Text style={styles.headerTitle}>{actividad.title.toUpperCase()}</Text>

                {/* Badges horizontales */}
                <View style={styles.badgeRow}>
                    <View style={styles.badge}>
                        <Text style={styles.badgeText}>{duracionLabel(actividad.estimatedDuration)}</Text>
                    </View>
                    <View style={styles.badge}>
                        <Text style={styles.badgeText}>{CATEGORIA_LABEL[actividad.category]}</Text>
                    </View>
                    <View style={styles.badge}>
                        <Text style={styles.badgeText}>
                            {actividad.verificationMethod === 'both' ? 'Foto + Preguntas' : 
                             actividad.verificationMethod === 'photo' ? 'Foto' : 'Preguntas'}
                        </Text>
                    </View>
                </View>

                {/* Badge de Modo Estricto */}
                <View style={styles.modoEstrictoBadge}>
                    <Text style={styles.modoEstrictoText}>
                        Modo {actividad.routineMode === 'strict' ? 'Estricto' : 
                        actividad.routineMode === 'normal' ? 'Normal' : 'Flexible'}</Text>
                </View>
            </View>

            {/* ── Cuerpo / Lista de Pasos ── */}
            <ScrollView 
                style={styles.content}
                contentContainerStyle={styles.contentContext}
                showsVerticalScrollIndicator={false}
            >
                <View style={styles.cardPasos}>
                    {pasos.map((paso, index) => (
                        <View key={paso.id}>
                            <View style={styles.pasoRow}>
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
                                <Ionicons name={paso.icon} size={28} color="#A3B8CC" style={styles.pasoIcon} />
                            </View>
                            
                            {/* Separador intermedio si hay más de un paso */}
                            {index < pasos.length - 1 && <View style={styles.separador} />}
                        </View>
                    ))}
                </View>
            </ScrollView>

            {/* ── Botones de Acción Inferiores ── */}
            <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
                <TouchableOpacity style={styles.btnComenzar} onPress={handleComenzar}>
                    <Text style={styles.btnComenzarText}>Comenzar verificación</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.btnDesbloqueo} onPress={handleDesbloqueoManual}>
                    <Text style={styles.btnDesbloqueoText}>Desbloqueo Manual</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F4F9FB', // Fondo sutil grisáceo/azul claro
    },
    header: {
        backgroundColor: '#1FA9A6',
        paddingHorizontal: 24,
        paddingBottom: 28,
        borderBottomLeftRadius: 32,
        borderBottomRightRadius: 32,
    },
    backBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.2)',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16,
    },
    headerSubtitle: {
        fontSize: 15,
        color: 'rgba(255,255,255,0.8)',
        fontWeight: '500',
    },
    headerTitle: {
        fontSize: 26,
        fontWeight: '900',
        color: '#fff',
        marginTop: 4,
        marginBottom: 12,
    },
    badgeRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginBottom: 12,
    },
    badge: {
        backgroundColor: 'rgba(255,255,255,0.25)',
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 12,
    },
    badgeText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '600',
    },
    modoEstrictoBadge: {
        alignSelf: 'flex-start',
        backgroundColor: '#167D7B',
        paddingHorizontal: 10,
        paddingVertical: 3,
        borderRadius: 8,
    },
    modoEstrictoText: {
        color: '#76FFFF',
        fontSize: 11,
        fontWeight: '700',
    },
    content: {
        flex: 1,
    },
    contentContext: {
        padding: 20,
    },
    cardPasos: {
        backgroundColor: '#fff',
        borderRadius: 20,
        padding: 16,
        shadowColor: '#0D4F5C',
        shadowOpacity: 0.08,
        shadowRadius: 12,
        elevation: 3,
    },
    pasoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
    },
    numeroCirculo: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#E2F7F7',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1.5,
        borderColor: '#1FA9A6',
    },
    numeroText: {
        color: '#1FA9A6',
        fontSize: 15,
        fontWeight: '700',
    },
    pasoInfo: {
        flex: 1,
        marginLeft: 14,
    },
    pasoTitulo: {
        fontSize: 15,
        fontWeight: '700',
        color: '#1E293B',
    },
    pasoDesc: {
        fontSize: 12,
        color: '#64748B',
        marginTop: 2,
    },
    pasoIcon: {
        marginLeft: 8,
    },
    separador: {
        height: 1,
        backgroundColor: '#EDF2F7',
        marginVertical: 4,
        marginLeft: 50, // Alineado para no cruzar el número
    },
    footer: {
        paddingHorizontal: 20,
        gap: 10,
        backgroundColor: '#F4F9FB',
    },
    btnComenzar: {
        backgroundColor: '#C85E02', // El naranja exacto de tu FAB
        borderRadius: 14,
        paddingVertical: 15,
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 2,
    },
    btnComenzarText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '700',
    },
    btnDesbloqueo: {
        backgroundColor: '#E0F7F7',
        borderWidth: 1,
        borderColor: '#B2EBF2',
        borderRadius: 14,
        paddingVertical: 14,
        alignItems: 'center',
        justifyContent: 'center',
    },
    btnDesbloqueoText: {
        color: '#1FA9A6',
        fontSize: 15,
        fontWeight: '700',
    },
    loadingOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(255, 255, 255, 0.85)',
        zIndex: 10,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        marginTop: 12,
        color: '#1FA9A6',
        fontSize: 16,
        fontWeight: '600',
    },
});