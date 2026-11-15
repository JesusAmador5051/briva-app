import { useEffect, useState } from 'react';
import { Image, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { useFonts } from 'expo-font';
import { getGamificacionSummary, type GamificacionSummary, type XpBreakdown } from '../api/gamificacion';
import { getNivel } from '../screens/progreso/niveles';

type Props = {
    resultado: XpBreakdown | null | undefined;
    onContinuar: () => void;
};

export default function ActividadCompletadaModal({ resultado, onContinuar }: Props) {
    const visible = resultado !== undefined;
    const { height } = useWindowDimensions();
    const [fuenteLista] = useFonts({ PressStart2P: require('../../assets/PressStart2P-Regular.ttf') });
    const [resumen, setResumen] = useState<GamificacionSummary | null>(null);

    useEffect(() => {
        if (!visible || !resultado?.total) return;
        let activo = true;
        setResumen(null);
        void getGamificacionSummary().then(datos => {
            if (activo) setResumen(datos);
        }).catch(() => {});
        return () => { activo = false; };
    }, [visible, resultado]);

    const nivel = resumen?.rewardsEnabled ? getNivel(resumen.xp) : null;
    const avance = nivel && resumen
        ? Math.min(100, Math.max(0, (resumen.xp - nivel.min) / (nivel.max - nivel.min) * 100))
        : 0;
    const conceptos = [
        { nombre: 'Verificación aprobada', puntos: resultado?.verification ?? 0 },
        { nombre: 'Respuestas correctas', puntos: resultado?.questions ?? 0 },
        { nombre: 'Bono Pomodoro', puntos: resultado?.pomodoro ?? 0 },
    ].filter(concepto => concepto.puntos > 0);

    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onContinuar}>
            <View style={styles.fondo}>
                <ScrollView style={[styles.tarjeta, { maxHeight: height * 0.9 }]} contentContainerStyle={styles.contenido}
                    accessibilityViewIsModal>
                    <Image source={require('../../assets/ganar.png')} style={styles.ilustracion} resizeMode="contain" />
                    {!!resultado?.total && (
                        <Text style={[styles.xp, fuenteLista && styles.pixel]}>+{resultado.total} XP</Text>
                    )}
                    <Text accessibilityRole="header" style={styles.titulo}>Actividad completada</Text>
                    {conceptos.length > 0 && (
                        <View style={styles.desglose}>
                            {conceptos.map(({ nombre, puntos }, index) => (
                                <View key={nombre} style={[styles.fila, index > 0 && styles.separador]}>
                                    <Text style={styles.concepto}>{nombre}</Text>
                                    <Text style={[styles.puntos, fuenteLista && styles.pixel]}>+{puntos} XP</Text>
                                </View>
                            ))}
                        </View>
                    )}
                    {!!resultado?.total && nivel && resumen && (
                        <View style={styles.nivel}>
                            <View style={styles.barra} accessibilityRole="progressbar"
                                accessibilityLabel={`Progreso del nivel ${nivel.nivel}`}
                                accessibilityValue={{ min: 0, max: 100, now: Math.round(avance) }}>
                                <View style={[styles.relleno, { width: `${avance}%` }]} />
                            </View>
                            <Text style={[styles.nivelTexto, fuenteLista && styles.pixel]}>
                                Nivel {nivel.nivel} · {resumen.xp}/{nivel.max} XP
                            </Text>
                        </View>
                    )}
                    <TouchableOpacity accessibilityRole="button" style={styles.boton} onPress={onContinuar}>
                        <Text style={styles.botonTexto}>Continuar</Text>
                    </TouchableOpacity>
                </ScrollView>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    fondo: { flex: 1, backgroundColor: '#0F172A66', justifyContent: 'center', padding: 20 },
    tarjeta: { flexGrow: 0, width: '100%', maxWidth: 420, alignSelf: 'center', borderRadius: 20, borderWidth: 1.5, borderColor: '#1FA9A6', backgroundColor: '#fff', elevation: 8 },
    contenido: { padding: 20, alignItems: 'center', gap: 12 },
    ilustracion: { width: 140, height: 140 },
    xp: { color: '#0F766E', fontSize: 24, fontWeight: '800', textAlign: 'center', paddingVertical: 4 },
    pixel: { fontFamily: 'PressStart2P', fontWeight: 'normal' },
    titulo: { color: '#0D1B3E', fontSize: 23, fontWeight: '800', textAlign: 'center' },
    desglose: { alignSelf: 'stretch' },
    fila: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10 },
    separador: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#CBD5E1' },
    concepto: { flex: 1, color: '#475569', fontSize: 14 },
    puntos: { color: '#0F766E', fontSize: 11, fontWeight: '700' },
    nivel: { alignSelf: 'stretch', gap: 10, paddingTop: 2 },
    barra: { height: 14, borderRadius: 7, backgroundColor: '#E2E8F0', overflow: 'hidden' },
    relleno: { height: '100%', borderRadius: 7, backgroundColor: '#1FA9A6' },
    nivelTexto: { color: '#475569', fontSize: 10, textAlign: 'center' },
    boton: { alignSelf: 'stretch', minHeight: 46, padding: 10, borderRadius: 10, backgroundColor: '#0F766E', alignItems: 'center', justifyContent: 'center' },
    botonTexto: { color: '#fff', fontSize: 17, fontWeight: '800' },
});
