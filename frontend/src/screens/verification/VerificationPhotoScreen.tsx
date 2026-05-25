import React, { useState } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    Image,
    Alert,
    ScrollView,
    ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
// 🟢 Importamos el manipulador para comprimir antes de convertir a Base64
import * as ImageManipulator from 'expo-image-manipulator';
import { evaluatePhotoFn } from '../../api/verification.api';

export default function VerificationPhotoScreen({ navigation, route }: any) {
    const insets = useSafeAreaInsets();
    const actividad = route?.params?.actividad;

    const [fotoUri, setFotoUri] = useState<string | null>(null);
    const [evaluating, setEvaluating] = useState(false);

    // Función para abrir la cámara del celular
    const abrirCamara = async () => {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();

        if (status !== 'granted') {
            Alert.alert('Permiso requerido', 'Necesitamos acceso a tu cámara para validar la evidencia.');
            return;
        }

        const resultado = await ImagePicker.launchCameraAsync({
            mediaTypes: 'images',
            allowsEditing: true,
            aspect: [4, 3],
            quality: 0.1, // Calidad media inicial
            base64: false, // 🔴 NO pedir Base64 aquí (Evita el crasheo de memoria)
        });

        if (!resultado.canceled && resultado.assets && resultado.assets.length > 0) {
            setFotoUri(resultado.assets[0].uri);
        }
    };

    // Función para enviar a IA
    const handleSiguiente = async () => {
        if (!fotoUri) {
            Alert.alert('Foto obligatoria', 'Por favor, toma una foto para poder continuar.');
            return;
        }
        
        // 1. Encendemos el estado de carga y bloqueamos botones
       setEvaluating(true);
    console.log("=== 1. INICIANDO PROCESO ===");

    try {
    
        const fotoComprimida = await ImageManipulator.manipulateAsync(
            fotoUri,
            [{ resize: { width: 800 } }], 
            { 
                compress: 0.6, 
                format: ImageManipulator.SaveFormat.JPEG,
                base64: false 
            }
        );
        console.log("=== 2. COMPRESIÓN TERMINADA, BASE64 GENERADO ===");

        console.log("=== 3. ENVIANDO A LA API... (Esperando respuesta) ===");
        const result = await evaluatePhotoFn(actividad.id, fotoComprimida.uri);
        console.log("=== 4. RESPUESTA RECIBIDA DESDE EL BACKEND ===");

            // 🟢 LA SOLUCIÓN: Si es modo BOTH, leemos 'photoApproved'. Si es solo PHOTO, leemos 'approved'.
            const fotoAceptada = actividad.verificationMethod === 'both' || actividad.verificationMethod === 'BOTH'
            ? result.photoApproved 
            : result.approved;

        if (fotoAceptada) {
            // 📸 ¡La foto está perfecta!
            if (actividad.verificationMethod === 'both' || actividad.verificationMethod === 'BOTH') {
                // Modo Ambos: Pasamos al paso 2 (Preguntas)
                Alert.alert(
                    '¡Foto aprobada! 📸✨',
                    'La IA validó tu imagen con éxito. Ahora pasemos a responder las preguntas de verificación.',
                    [{ 
                        text: 'Ir a las preguntas', 
                        onPress: () => navigation.navigate('VerificationQuestions', { actividad }) 
                    }]
                );
            } else {
                // Modo Solo Foto: Actividad completada
                Alert.alert(
                    '¡Verificación Exitosa! 📸✨',
                    'La IA analizó tu foto y confirmó la evidencia.',
                    [{ text: 'Excelente', onPress: () => navigation.navigate('Tabs', { screen: 'Home' }) }]
                );
            }
        } else {
            // ❌ Este bloque SÓLO se ejecutará si 'photoAceptada' es false (es decir, cuando mandes la foto que NO ES)
            setFotoUri(null); 
            Alert.alert(
                'Foto no válida ❌',
                'La IA no logró identificar la evidencia de la actividad. Intenta tomarla con mejor luz.',
                [{ text: 'Entendido' }]
            );
        }

        } catch (error: any) {
            Alert.alert(
                'Error al evaluar',
                error?.response?.data?.message || 'Hubo un problema con el servidor al procesar la imagen.'
            );
        } finally {
            // 🟢 LA MAGIA ESTÁ AQUÍ: Este bloque garantiza que el spinner se apague SIEMPRE
            setEvaluating(false);
        }
    };

    return (
        <View style={{ flex: 1, backgroundColor: '#FFFF' }}>
            <View style={{ height: insets.top, backgroundColor: '#FFFF' }} />

            <View style={styles.headerCard}>
                <View style={styles.topRow}>
                    <TouchableOpacity
                        onPress={() => navigation?.goBack()}
                        style={styles.backBtn}
                        disabled={evaluating}
                    >
                        <Ionicons name="arrow-back" size={24} color="#1FA9A6" />
                    </TouchableOpacity>
                    <View style={{ marginLeft: 12 }}>
                        <Text style={styles.headerTitulo}>Verificación</Text>
                        <Text style={styles.headerSubtituloTeal}>paso 1 de 2</Text>
                        <Text style={styles.headerCaption}>
                            {actividad ? `Evidencia para: ${actividad.title}` : 'Toma una foto de tu entorno de trabajo'}
                        </Text>
                    </View>
                </View>
            </View>

            <ScrollView
                style={{ flex: 1, backgroundColor: '#E8FFFF' }}
                contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
            >
                <View style={styles.card}>

                    <View style={styles.contenedorFoto}>
                        {fotoUri ? (
                            <Image source={{ uri: fotoUri }} style={styles.fotoPreview} />
                        ) : (
                            <View style={styles.placeholderFoto}>
                                <Ionicons name="camera-outline" size={50} color="#1FA9A6" />
                                <Text style={styles.placeholderTexto}>
                                    Aún no has tomado la foto de evidencia
                                </Text>
                            </View>
                        )}
                    </View>

                    <TouchableOpacity
                        style={[
                            styles.btnCamara,
                            fotoUri ? styles.btnCamaraSecundario : null,
                            evaluating && { opacity: 0.5 }
                        ]}
                        onPress={abrirCamara}
                        disabled={evaluating}
                    >
                        <Ionicons
                            name={fotoUri ? "refresh" : "camera"}
                            size={18}
                            color={fotoUri ? "#1FA9A6" : "#fff"}
                        />
                        <Text style={[styles.btnCamaraTexto, fotoUri ? styles.btnCamaraTextoSecundario : null]}>
                            {fotoUri ? "Tomar otra foto" : "Capturar Evidencia"}
                        </Text>
                    </TouchableOpacity>

                    <View style={styles.separador} />

                    <View style={styles.botones}>
                        <TouchableOpacity
                            style={styles.btnSecundario}
                            onPress={() => navigation?.goBack()}
                            disabled={evaluating}
                        >
                            <Text style={styles.btnSecundarioText}>Cancelar</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.btnPrimario, evaluating && styles.btnDisabled]}
                            onPress={handleSiguiente}
                            disabled={evaluating}
                        >
                            {evaluating ? (
                                <ActivityIndicator color="#fff" size="small" />
                            ) : (
                                <>
                                    <Text style={styles.btnPrimarioText}>Enviar a IA</Text>
                                    <Ionicons name="sparkles" size={16} color="#fff" />
                                </>
                            )}
                        </TouchableOpacity>
                    </View>

                </View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    headerCard: { backgroundColor: '#fff', paddingHorizontal: 16, paddingTop: 10, paddingBottom: 20, marginBottom: 12 },
    topRow: { flexDirection: 'row', alignItems: 'center' },
    backBtn: { padding: 4 },
    headerTitulo: { fontSize: 30, fontWeight: '900', color: '#0D1B3E', lineHeight: 34 },
    headerSubtituloTeal: { fontSize: 30, fontWeight: '900', color: '#1FA9A6', lineHeight: 34, marginBottom: 2 },
    headerCaption: { fontSize: 12, color: '#888', fontStyle: 'italic', marginTop: 2 },
    card: { backgroundColor: '#fff', borderRadius: 18, padding: 20, shadowColor: '#0D4F5C', shadowOpacity: 0.06, shadowRadius: 12, elevation: 3 },
    contenedorFoto: { width: '100%', height: 250, borderRadius: 12, backgroundColor: '#F0FAFA', borderWidth: 2, borderColor: '#B2E8E6', borderStyle: 'dashed', overflow: 'hidden', marginBottom: 16 },
    placeholderFoto: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
    placeholderTexto: { textAlign: 'center', color: '#888', fontSize: 14, marginTop: 10 },
    fotoPreview: { width: '100%', height: '100%', resizeMode: 'cover' },
    btnCamara: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#1FA9A6', borderRadius: 10, paddingVertical: 12, gap: 8, marginBottom: 10 },
    btnCamaraSecundario: { backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#1FA9A6' },
    btnCamaraTexto: { color: '#fff', fontWeight: 'bold', fontSize: 15 },
    btnCamaraTextoSecundario: { color: '#1FA9A6' },
    separador: { height: 1, backgroundColor: '#e8f7f7', marginVertical: 14 },
    botones: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
    btnPrimario: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#C85E02', borderRadius: 10, paddingVertical: 13, gap: 6 },
    btnDisabled: { backgroundColor: '#CBD5E1' },
    btnPrimarioText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },
    btnSecundario: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#1FA9A6', borderRadius: 10, paddingVertical: 13, gap: 6, backgroundColor: '#fff' },
    btnSecundarioText: { color: '#1FA9A6', fontWeight: '600', fontSize: 15 },
});