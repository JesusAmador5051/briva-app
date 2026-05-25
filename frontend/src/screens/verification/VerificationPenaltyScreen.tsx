import React, { useState, useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Alert,
    AppState,
    AppStateStatus,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppBlocker } from '../../hooks/useAppBlocker'; // <-- Importamos tu hook nativo
import { manualUnlockFn } from '../../api/verification.api';
import { useConfigStore } from '../../store/configStore';

export default function VerificationPenaltyScreen({ route, navigation }: any) {
    const insets = useSafeAreaInsets();
    const { actividad } = route.params;
    const config = useConfigStore((state) => state.config);
    const mode = config?.routineMode || 'normal';


    // Extraemos la función para sincronizar/desbloquear apps
    const { syncBlockedApps } = useAppBlocker();

    // 10 minutos = 600 segundos (ajusta este valor si necesitas menos tiempo de prueba)
    const initialTime = mode === 'strict' ? 600 : 300; 
    const [timeLeft, setTimeLeft] = useState(initialTime);

    const endTimeRef = useRef(Date.now() + initialTime * 1000);

    const isFinishedRef = useRef(false);

    useEffect(() => {
        const updateTimer = () => {
            if (isFinishedRef.current) return;

            const now = Date.now();
            const remainingSeconds = Math.max(0, Math.ceil((endTimeRef.current - now) / 1000));
            
            setTimeLeft(remainingSeconds);

            if (remainingSeconds <= 0) {
                isFinishedRef.current = true; 
                handlePenaltyFinished();
            }
        };

        const interval = setInterval(updateTimer, 1000);
        
        const subscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
            if (nextAppState === 'active') {
                updateTimer(); // Forzamos recálculo inmediato al volver
            }
        });

        return () => {
            clearInterval(interval);
            subscription.remove();
        };
    }, []);

    const formatTime = (seconds: number): string => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    const handlePenaltyFinished = async () => {
        try {
            
            await manualUnlockFn(actividad.id);
            
            // Mandamos un arreglo vacío al módulo nativo para que libere todas las apps bloqueadas
            await syncBlockedApps([]); 
            
            Alert.alert(
                '🔓 Bloqueo Liberado',
                'El tiempo de penalización ha terminado. Tus aplicaciones han sido desbloqueadas.',
                [
                    { 
                        text: 'Ir al Inicio', 
                        onPress: () => {
                            navigation.reset({
                                index: 0,
                                routes: [{ name: 'Tabs', params: { screen: 'Home' } }],
                            });
                        } 
                    }
                ]
            );
        } catch (error) {
            console.warn("Error al desbloquear apps:", error);
            // Redirigimos de todas formas aunque falle el código nativo
            await syncBlockedApps([]);
            navigation.reset({
                index: 0,
                routes: [{ name: 'Tabs', params: { screen: 'Home' } }],
            });
        }
    };

    const handleSeguirVerificando = () => {
        // Si se arrepiente, lo regresamos a la pantalla de resumen para que verifique con foto/preguntas
        navigation.goBack();
    };

    return (
        <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom + 16 }]}>
            <View style={styles.content}>
                
                <View style={styles.iconContainer}>
                    <Ionicons name="lock-closed" size={54} color="#1FA9A6" />
                </View>

                {/* Contador Circular de Castigo */}
                <View style={styles.timerCircle}>
                    <Text style={styles.timerText}>{formatTime(timeLeft)}</Text>
                    <Text style={styles.timerSubtitle}>RESTANTE</Text>
                </View>

                <Text style={styles.title}>Espera para desbloquear</Text>
                <Text style={styles.description}>
                    El bloqueo de apps se liberará automáticamente cuando termine el contador.
                </Text>

                <View style={styles.warningCard}>
                    <Ionicons name="warning" size={20} color="#D84315" style={styles.warningIcon} />
                    <Text style={styles.warningText}>
                        <Text style={{ fontWeight: '700' }}>Modo {mode === 'strict' ? 'Estricto' : 'Normal'}:</Text>
                        La actividad se registró como no completada. No ganarás XP.
                    </Text>
                </View>

            </View>

            <View style={styles.footer}>
                <TouchableOpacity style={styles.btnBack} onPress={handleSeguirVerificando}>
                    <Text style={styles.btnBackText}>Cancelar - seguir verificando</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F4F9FB' },
    content: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 },
    iconContainer: { marginBottom: 32 },
    timerCircle: {
        width: 170, height: 170, borderRadius: 85, borderWidth: 5,
        borderColor: '#FFB74D', backgroundColor: '#fff',
        alignItems: 'center', justifyContent: 'center',
        shadowColor: '#0D4F5C', shadowOpacity: 0.05, shadowRadius: 10, elevation: 2,
        marginBottom: 28,
    },
    timerText: { fontSize: 34, fontWeight: '900', color: '#1E293B' },
    timerSubtitle: { fontSize: 12, fontWeight: '700', color: '#94A3B8', marginTop: 2, letterSpacing: 1 },
    title: { fontSize: 21, fontWeight: '800', color: '#1E293B', textAlign: 'center', marginBottom: 8 },
    description: { fontSize: 14, color: '#64748B', textAlign: 'center', lineHeight: 20, paddingHorizontal: 10, marginBottom: 32 },
    warningCard: {
        flexDirection: 'row', backgroundColor: '#FFF3E0', borderWidth: 1,
        borderColor: '#FFCC80', borderRadius: 14, padding: 14, alignItems: 'center',
    },
    warningIcon: { marginRight: 10 },
    warningText: { flex: 1, fontSize: 13, color: '#D84315', lineHeight: 18 },
    footer: { paddingHorizontal: 24 },
    btnBack: { backgroundColor: '#E2E8F0', borderRadius: 14, paddingVertical: 15, alignItems: 'center', justifyContent: 'center' },
    btnBackText: { color: '#64748B', fontSize: 15, fontWeight: '700' },
});