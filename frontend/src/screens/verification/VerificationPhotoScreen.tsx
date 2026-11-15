import React, { useState, useEffect, useRef } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    Image,
    Alert,
    ScrollView,
    ActivityIndicator,
    useWindowDimensions
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { evaluatePhotoFn } from '../../api/verification.api';
import ActividadCompletadaModal from '../../components/ActividadCompletadaModal';
import type { XpBreakdown } from '../../api/gamificacion';
import { confirmarCancelarVerificacion } from './confirmarCancelarVerificacion';
import { guardarCapturaPendiente, type Captura } from './capturaPendiente';

const MOTIVO_POR_DEFECTO =
    'La IA no pudo identificar la evidencia de la actividad en la foto.';

function posicionInicial({ width, height }: Captura) {
    return {
        x: (width - Math.min(width, Math.floor(height * 4 / 3))) / 2,
        y: (height - Math.min(height, Math.floor(width * 3 / 4))) / 2,
    };
}

export default function VerificationPhotoScreen({ navigation, route }: any) {
    const insets = useSafeAreaInsets();
    const cameraRef = useRef<CameraView>(null);
    const [permiso, solicitarPermiso] = useCameraPermissions();
    const [camaraVisible, setCamaraVisible] = useState(false);
    const [camaraLista, setCamaraLista] = useState(false);
    const capturando = useRef(false);
    const actividad = route?.params?.actividad;
    const cancelarVerificacion = () => confirmarCancelarVerificacion(() =>
        navigation.navigate('Tabs', { screen: 'Home' }));
    const { width: anchoPantalla } = useWindowDimensions();

    const [fotoUri, setFotoUri] = useState<string | null>(null);
    const [captura, setCaptura] = useState<Captura | null>(null);
    const [posicion, setPosicion] = useState({ x: 0, y: 0 });
    const registroVistaPrevia = useRef<Promise<void>>(Promise.resolve());
    const arrastre = useRef({ x: 0, y: 0, pageX: 0, pageY: 0 });
    const [procesando, setProcesando] = useState(false);
    const [evaluating, setEvaluating] = useState(false);
    const [resultadoCompletado, setResultadoCompletado] = useState<XpBreakdown | null>();

    const prepararRecorte = (foto: Captura) => {
        if (foto.width < 2 || foto.height < 2 || !foto.width || !foto.height) {
            void guardarCapturaPendiente(null);
            Alert.alert('No se pudo abrir la foto', 'Toma otra foto para reintentar.');
            return;
        }
        setPosicion(posicionInicial(foto));
        setCaptura(foto);
    };

    // Si hay valor, la última foto fue rechazada y mostramos la tarjeta con el motivo
    const [rechazo, setRechazo] = useState<{ motivo: string } | null>(null);

    // Foto recuperada tras un reinicio del proceso (la envía AppNavigator)
    useEffect(() => {
        const pendiente = route?.params?.fotoPendiente;
        if (pendiente) {
            prepararRecorte(pendiente);
        }
    }, [route?.params?.fotoPendiente]);

    const esModoAmbos =
        actividad?.verificationMethod === 'both' || actividad?.verificationMethod === 'BOTH';

    const abrirCamara = async () => {
        try {
            const acceso = permiso?.granted ? permiso : await solicitarPermiso();
            if (!acceso.granted) {
                Alert.alert('Permiso requerido', 'Permite el acceso a la cámara o elige una foto de la galería.');
                return;
            }
            setCamaraLista(false);
            setCamaraVisible(true);
        } catch {
            Alert.alert('No se pudo abrir la cámara', 'Vuelve a intentarlo.');
        }
    };

    const obtenerFoto = async (origen: 'camara' | 'galeria') => {
        if (capturando.current || (origen === 'camara' && !camaraLista)) return;
        capturando.current = true;
        setProcesando(true);
        try {
            await guardarCapturaPendiente({
                actividad,
                etapa: origen === 'camara' ? 'Cámara abierta' : 'Galería abierta',
            });

            let foto;
            if (origen === 'camara') {
                foto = await cameraRef.current?.takePictureAsync({ quality: 0.85 });
                if (!foto) throw new Error('La cámara no devolvió una foto');
            } else {
                const resultado = await ImagePicker.launchImageLibraryAsync({
                    mediaTypes: 'images',
                    allowsEditing: false,
                    quality: 1,
                });
                foto = resultado.assets?.[0];
            }

            if (!foto) {
                await guardarCapturaPendiente(null);
                return;
            }

            const { uri, width, height } = foto;
            const captura = { uri, width, height };
            await guardarCapturaPendiente({ actividad, foto: captura, etapa: 'Foto recibida' });
            setCamaraVisible(false);
            prepararRecorte(captura);
        } catch (error) {
            await guardarCapturaPendiente(null);
            console.warn('No se pudo obtener la foto:', error);
            Alert.alert('No se pudo obtener la foto', 'Puedes volver a intentarlo.');
        } finally {
            capturando.current = false;
            setProcesando(false);
        }
    };

    if (camaraVisible) {
        return (
            <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: '#000' }}>
                <CameraView
                    ref={cameraRef}
                    style={{ flex: 1 }}
                    facing="back"
                    onCameraReady={() => setCamaraLista(true)}
                    onMountError={({ message }) => {
                        console.warn('Error al iniciar la cámara:', message);
                        setCamaraVisible(false);
                        Alert.alert('No se pudo iniciar la cámara', 'Vuelve a intentarlo o elige una foto de la galería.');
                    }}
                />
                <View style={[styles.botones, { padding: 16, paddingBottom: insets.bottom + 16 }]}>
                    <TouchableOpacity style={styles.btnSecundario} disabled={procesando} onPress={() => setCamaraVisible(false)}>
                        <Text style={styles.btnSecundarioText}>Cancelar</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.btnPrimario, (!camaraLista || procesando) && styles.btnDisabled]}
                        disabled={!camaraLista || procesando}
                        onPress={() => obtenerFoto('camara')}
                    >
                        {procesando ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnPrimarioText}>Tomar foto</Text>}
                    </TouchableOpacity>
                </View>
            </View>
        );
    }

    if (captura) {
        const escala = Math.min((anchoPantalla - 32) / captura.width, 360 / captura.height);
        const width = Math.min(captura.width, Math.floor(captura.height * 4 / 3));
        const height = Math.min(captura.height, Math.floor(captura.width * 3 / 4));

        const cerrarRecorte = async () => {
            setCaptura(null);
            await registroVistaPrevia.current;
            await guardarCapturaPendiente(null);
        };

        const confirmarRecorte = async () => {
            setProcesando(true);
            try {
                const foto = await ImageManipulator.manipulateAsync(captura.uri, [
                    { crop: { originX: Math.round(posicion.x), originY: Math.round(posicion.y), width, height } },
                    { resize: { width: Math.min(width, 800) } },
                ], { compress: 0.85, format: ImageManipulator.SaveFormat.JPEG });
                setFotoUri(foto.uri);
                setRechazo(null);
                await cerrarRecorte();
            } catch (error) {
                console.warn('Error al recortar la evidencia:', error);
                Alert.alert('No se pudo recortar la foto', 'Inténtalo de nuevo o toma otra foto.');
            } finally {
                setProcesando(false);
            }
        };

        return (
            <View style={{ flex: 1, padding: 16, paddingTop: insets.top + 16, backgroundColor: '#E8FFFF', gap: 16 }}>
                <Text style={styles.headerTitulo}>Recortar foto</Text>
                <Text>Desliza el marco para encuadrar la evidencia.</Text>
                <View
                    style={{ width: captura.width * escala, height: captura.height * escala, alignSelf: 'center' }}
                    onStartShouldSetResponder={() => !procesando}
                    onResponderGrant={({ nativeEvent }) => {
                        arrastre.current = { ...posicion, pageX: nativeEvent.pageX, pageY: nativeEvent.pageY };
                    }}
                    onResponderMove={({ nativeEvent }) => {
                        const { x, y, pageX, pageY } = arrastre.current;
                        setPosicion({
                            x: Math.max(0, Math.min(captura.width - width, x + (nativeEvent.pageX - pageX) / escala)),
                            y: Math.max(0, Math.min(captura.height - height, y + (nativeEvent.pageY - pageY) / escala)),
                        });
                    }}
                >
                    <Image
                        source={{ uri: captura.uri }}
                        style={styles.fotoPreview}
                        resizeMode="stretch"
                        resizeMethod="resize"
                        onLoad={() => {
                            registroVistaPrevia.current = guardarCapturaPendiente({
                                actividad, foto: captura, etapa: 'Vista previa cargada',
                            });
                        }}
                        onError={() => {
                            registroVistaPrevia.current = guardarCapturaPendiente({
                                actividad, foto: captura, etapa: 'Error al cargar la vista previa',
                            });
                            Alert.alert('No se pudo cargar la vista previa', 'Cancela el recorte y vuelve a tomar la foto.');
                        }}
                    />
                    <View pointerEvents="none" style={{
                        position: 'absolute', borderWidth: 2, borderColor: '#fff',
                        left: posicion.x * escala, top: posicion.y * escala,
                        width: width * escala, height: height * escala,
                    }} />
                </View>
                <View style={styles.botones}>
                    <TouchableOpacity style={styles.btnSecundario} disabled={procesando} onPress={async () => {
                        setProcesando(true);
                        await cerrarRecorte();
                        setProcesando(false);
                    }}>
                        <Text style={styles.btnSecundarioText}>Cancelar</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.btnPrimario} disabled={procesando} onPress={confirmarRecorte}>
                        {procesando ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnPrimarioText}>Usar recorte</Text>}
                    </TouchableOpacity>
                </View>
            </View>
        );
    }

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
                    setResultadoCompletado(result.xpBreakdown ?? null);
                }
            } else {
                // Rechazada: conservamos la foto y mostramos el motivo en pantalla.
                // Ajusta los nombres de campo según lo que devuelva tu backend.
                const motivo: string =
                    result?.reason ?? result?.feedback ?? result?.message ?? MOTIVO_POR_DEFECTO;
                setRechazo({ motivo });
            }
        } catch (error: any) {
            // TEMPORAL: mostrar el error real para diagnosticar
            const status = error?.response?.status;
            const detalle = error?.response?.data?.message;
            Alert.alert(
                'No se pudo evaluar la foto',
                `[${status ?? 'sin respuesta'}] ` +
                    (Array.isArray(detalle)
                        ? detalle.join(', ')
                        : detalle ?? error?.message ?? 'Error desconocido')
            );
        } finally {
            setEvaluating(false);
        }
    };

    const fotoRechazada = !!rechazo;

    return (
        <View style={{ flex: 1, backgroundColor: '#FFFF' }}>
            <ActividadCompletadaModal resultado={resultadoCompletado} onContinuar={() => {
                setResultadoCompletado(undefined);
                navigation.navigate('Tabs', { screen: 'Home' });
            }} />
            <View style={{ height: insets.top, backgroundColor: '#FFFF' }} />

            <View style={styles.headerCard}>
                <View style={styles.topRow}>
                    <TouchableOpacity
                        onPress={cancelarVerificacion}
                        style={styles.backBtn}
                    disabled={evaluating || procesando}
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
                        disabled={evaluating || procesando}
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

                    <TouchableOpacity
                        style={[styles.btnCamara, styles.btnCamaraSecundario]}
                        onPress={() => obtenerFoto('galeria')}
                        disabled={evaluating || procesando}
                    >
                        <Ionicons name="images-outline" size={18} color="#1FA9A6" />
                        <Text style={[styles.btnCamaraTexto, styles.btnCamaraTextoSecundario]}>Elegir de la galería</Text>
                    </TouchableOpacity>

                    <View style={styles.separador} />

                    <View style={styles.botones}>
                        <TouchableOpacity
                            style={styles.btnSecundario}
                            onPress={cancelarVerificacion}
                            disabled={evaluating || procesando}
                        >
                            <Text style={styles.btnSecundarioText}>Cancelar</Text>
                        </TouchableOpacity>

                        {/* Si la foto fue rechazada, no tiene sentido reenviar la misma */}
                        <TouchableOpacity
                            style={[styles.btnPrimario, (evaluating || procesando || fotoRechazada || !fotoUri) && styles.btnDisabled]}
                            onPress={handleSiguiente}
                            disabled={evaluating || procesando || fotoRechazada || !fotoUri}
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
