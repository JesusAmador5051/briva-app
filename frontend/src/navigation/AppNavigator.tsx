import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { useEffect } from 'react';
import { Alert, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useAuthStore } from '../store/authStore';
import { useConfigStore } from '../store/configStore';
import AuthNavigator from './AuthNavigator';
import TabNavigator from './TabNavigator';
import * as Notifications from 'expo-notifications';
import { guardarCapturaPendiente, leerCapturaPendiente } from '../screens/verification/capturaPendiente';

export const navigationRef = createNavigationContainerRef<any>();

export default function AppNavigator() {
    const { isAuthenticated, loadTokens } = useAuthStore();
    const loadConfig = useConfigStore((state) => state.loadConfig);

    useEffect(() => {
        loadTokens();
    }, []);

    useEffect(() => {
        if (isAuthenticated) {
            loadConfig();
        }
    }, [isAuthenticated]);

    // Recupera la foto si Android mató el proceso mientras la cámara estaba abierta
    useEffect(() => {
        if (!isAuthenticated || Platform.OS !== 'android') return;
        let cancelado = false;
        let espera: ReturnType<typeof setTimeout> | undefined;

        const recuperarFoto = async () => {
            try {
                const pendiente = await leerCapturaPendiente();
                if (!pendiente || cancelado) return;
                const { actividad, etapa } = pendiente;
                let foto = pendiente.foto;
                for (let intento = 0; !foto && !cancelado && intento < 4; intento++) {
                    const resultado = await ImagePicker.getPendingResultAsync();
                    if (cancelado) return;
                    if (resultado && 'assets' in resultado && !resultado.canceled && resultado.assets[0]) {
                        const { uri, width, height } = resultado.assets[0];
                        foto = { uri, width, height };
                        await guardarCapturaPendiente({ actividad, foto, etapa: 'Foto recibida' });
                    } else if (resultado) {
                        break;
                    } else if (intento < 3) {
                        // El resultado nativo puede llegar después de montar el navegador.
                        await new Promise(resolve => setTimeout(resolve, 300));
                    }
                }

                let intentos = 0;
                const irAFoto = () => {
                    if (cancelado) return;
                    if (navigationRef.isReady()) {
                        Alert.alert(
                            'Captura interrumpida',
                            `Última etapa guardada: ${etapa ?? 'Cámara abierta'}.`,
                            [
                                { text: 'Descartar', style: 'cancel', onPress: () => void guardarCapturaPendiente(null) },
                                ...(foto ? [{
                                    text: 'Abrir recorte',
                                    onPress: () => navigationRef.navigate('VerificationPhoto', { actividad, fotoPendiente: foto }),
                                }] : [{
                                    text: 'Volver a verificación',
                                    onPress: async () => {
                                        await guardarCapturaPendiente(null);
                                        if (!cancelado) navigationRef.navigate('VerificationPhoto', { actividad });
                                    },
                                }]),
                            ],
                        );
                    } else if (intentos++ < 25) {
                        espera = setTimeout(irAFoto, 200);
                    }
                };
                irAFoto();
            } catch (error) {
                console.warn('No se pudo consultar la captura pendiente:', error);
            }
        };

        recuperarFoto();
        return () => {
            cancelado = true;
            clearTimeout(espera);
        };
    }, [isAuthenticated]);

    useEffect(() => {
        const sub = Notifications.addNotificationResponseReceivedListener(response => {
            const type = response.notification.request.content.data?.type;
            if (type === 'rescheduling' || type === 'overdue_reminder') {
                if (navigationRef.isReady()) {
                    navigationRef.navigate('Atrasadas');
                }
            }
        });
        return () => sub.remove();
    }, []);

    return (
        <NavigationContainer ref={navigationRef}>
            {isAuthenticated ? <TabNavigator /> : <AuthNavigator />}
        </NavigationContainer>
    );
}
