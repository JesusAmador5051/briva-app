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
import * as ImageManipulator from 'expo-image-manipulator';
import { evaluatePhotoFn } from '../../api/verification.api';

const MOTIVO_POR_DEFECTO =
    'La IA no pudo identificar la evidencia de la actividad en la foto.';

export default function VerificationPhotoScreen({ navigation, route }: any) {
    const insets = useSafeAreaInsets();
    const actividad = route?.params?.actividad;

    const [fotoUri, setFotoUri] = useState<string | null>(null);
    const [evaluating, setEvaluating] = useState(false);

    // Si hay valor, la última foto fue rechazada y mostramos la tarjeta con el motivo
    const [rechazo, setRechazo] = useState<{ motivo: string } | null>(null);

    const esModoAmbos =
        actividad?.verificationMethod === 'both' || actividad?.verificationMethod === 'BOTH';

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
            // Antes estaba en 0.1: esa calidad tan baja puede causar rechazos de la IA.
            // El ImageManipulator ya reduce el tamaño antes de enviar.
            quality: 0.7,
            base64: false,
        });

        if (!resultado.canceled && resultado.assets && resultado.assets.length > 0) {
            setFotoUri(resultado.assets[0].uri);
            setRechazo(null); // foto nueva = se limpia el rechazo anterior
        }
    };

    const handleSiguiente = async () => {
        if (!fotoUri) {
            Alert.alert('Foto obligatoria', 'Por favor, toma una foto para poder continuar.');
            return;
        }

        setEvaluating(true);
        setRechazo(null);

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

            const result = await evaluatePhotoFn(actividad.id, fotoComprimida.uri);

            const fotoAceptada = esModoAmbos ? result.photoApproved : result.approved;

            if (fotoAceptada) {
                if (esModoAmbos) {
                    Alert.alert(
                        '¡Foto aprobada! 📸✨',
                        'La IA validó tu imagen con éxito. Ahora pasemos a responder las preguntas de verificación.',
                        [{
                            text: 'Ir a las preguntas',
                            onPress: () => navigation.navigate('VerificationQuestions', { actividad })
                        }]
                    );
                } else {
                    Alert.alert(
                        '¡Verificación Exitosa! 📸✨',
                        'La IA analizó tu foto y confirmó la evidencia.',
                        [{ text: 'Excelente', onPress: () => navigation.navigate('Tabs', { screen: 'Home' }) }]
                    );
                }
            } else {
                // Rechazada: conservamos la foto y mostramos el motivo en pantalla.
                // Ajusta los nombres de campo según lo que devuelva tu backend.
                const motivo: string =
                    result?.reason ?? result?.feedback ?? result?.message ?? MOTIVO_POR_DEFECTO;
                setRechazo({ motivo });
            }
        } catch (error: any) {
            // Error de red o servidor: no es un rechazo de la IA
            Alert.alert(
                'No se pudo evaluar la foto',
                (error?.response?.data?.message ||
                    'Hubo un problema con el servidor. Tu actividad sigue en curso, intenta de nuevo en unos segundos.')
            );
        } finally {
            setEvaluating(false);
        }
    };

    const fotoRechazada = !!rechazo;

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

                    <View style={[styles.contenedorFoto, fotoRechazada && styles.contenedorFotoRechazada]}>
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

                    {/* Tarjeta de rechazo: motivo + estado de la actividad + qué hacer */}
                    {rechazo && (
                        <View style={styles.rechazoBox}>
                            <View style={styles.rechazoHeader}>
                                <Ionicons name="close-circle" size={20} color="#DC2626" />
                                <Text style={styles.rechazoTitulo}>La IA no aprobó esta foto</Text>
                            </View>

                            <Text style={styles.rechazoMotivo}>{rechazo.motivo}</Text>

                            <View style={styles.rechazoEstadoRow}>
                                <Ionicons name="checkmark-circle-outline" size={16} color="#16A34A" />
                                <Text style={styles.rechazoEstadoTexto}>
                                    Tu actividad sigue en curso y no se ha perdido nada. Toma otra foto para reintentar.
                                </Text>
                            </View>

                            <Text style={styles.rechazoTip}>
                                Tip: buena luz, enfoca la evidencia y evita fotos borrosas o muy lejanas.
                            </Text>
                        </View>
                    )}

                    <TouchableOpacity
                        style={[
                            styles.btnCamara,
                            fotoUri && !fotoRechazada ? styles.btnCamaraSecundario : null,
                            evaluating && { opacity: 0.5 }
                        ]}
                        onPress={abrirCamara}
                        disabled={evaluating}
                    >
                        <Ionicons
                            name={fotoRechazada ? 'camera' : fotoUri ? 'refresh' : 'camera'}
                            size={18}
                            color={fotoUri && !fotoRechazada ? '#1FA9A6' : '#fff'}
                        />
                        <Text
                            style={[
                                styles.btnCamaraTexto,
                                fotoUri && !fotoRechazada ? styles.btnCamaraTextoSecundario : null
                            ]}
                        >
                            {fotoRechazada
                                ? 'Reintentar con otra foto'
                                : fotoUri
                                    ? 'Tomar otra foto'
                                    : 'Capturar Evidencia'}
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

                        {/* Si la foto fue rechazada, no tiene sentido reenviar la misma */}
                        <TouchableOpacity
                            style={[styles.btnPrimario, (evaluating || fotoRechazada || !fotoUri) && styles.btnDisabled]}
                            onPress={handleSiguiente}
                            disabled={evaluating || fotoRechazada}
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
    contenedorFotoRechazada: { borderColor: '#FF9E85', borderStyle: 'solid', backgroundColor: '#FEF2F2' },
    placeholderFoto: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
    placeholderTexto: { textAlign: 'center', color: '#888', fontSize: 14, marginTop: 10 },
    fotoPreview: { width: '100%', height: '100%', resizeMode: 'cover' },

    rechazoBox: { backgroundColor: '#FEF2F2', borderColor: '#FF9E85', borderWidth: 1, borderRadius: 12, padding: 14, marginBottom: 14, gap: 8 },
    rechazoHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    rechazoTitulo: { fontSize: 15, fontWeight: '800', color: '#B91C1C' },
    rechazoMotivo: { fontSize: 13, color: '#333', lineHeight: 19 },
    rechazoEstadoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
    rechazoEstadoTexto: { flex: 1, fontSize: 12, color: '#166534', lineHeight: 17 },
    rechazoTip: { fontSize: 12, color: '#888', fontStyle: 'italic', lineHeight: 17 },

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