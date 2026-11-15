import { useState, ReactNode } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    LayoutAnimation,
    Platform,
    UIManager,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import InfoTooltip from './infotooltip';
// En Android la animación de layout hay que habilitarla a mano
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface Props {
    /** Título de la sección (se muestra como los demás títulos de sección) */
    titulo: string;
    /** Texto corto que se ve con la sección cerrada (ej. "Avisarme 15 minutos antes") */
    resumen?: string;
    /** Ícono "i" opcional junto al título */
    info?: { titulo: string; descripcion: string };
    /** Abierta al inicio (modo no controlado) */
    defaultOpen?: boolean;
    /** Modo controlado: si lo pasas, tú decides cuándo se abre */
    open?: boolean;
    onToggle?: (abierto: boolean) => void;
    /** Título en gris claro, para secciones deshabilitadas */
    atenuado?: boolean;
    children: ReactNode;
}

/**
 * Sección que se puede plegar para ocultar opciones avanzadas.
 * Mejora 44: ocultar lo avanzado en menús desplegables.
 */
export default function Collapsible({
    titulo,
    resumen,
    info,
    defaultOpen = false,
    open,
    onToggle,
    atenuado = false,
    children,
}: Props) {
    const [abiertoInterno, setAbiertoInterno] = useState(defaultOpen);
    const abierto = open ?? abiertoInterno;

    const alternar = () => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        const nuevo = !abierto;
        setAbiertoInterno(nuevo);
        onToggle?.(nuevo);
    };

    return (
        <View style={s.wrapper}>
            <View style={s.header}>
                <TouchableOpacity
                    onPress={alternar}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityState={{ expanded: abierto }}
                    accessibilityLabel={`${titulo}, ${abierto ? 'abierto' : 'cerrado'}`}
                >
                    <Text style={[s.titulo, atenuado && s.tituloAtenuado]}>{titulo}</Text>
                </TouchableOpacity>

                {info && <InfoTooltip titulo={info.titulo} descripcion={info.descripcion} />}

                <TouchableOpacity
                    onPress={alternar}
                    activeOpacity={0.7}
                    style={s.derecha}
                    accessibilityElementsHidden
                    importantForAccessibility="no"
                >
                    {!abierto && !!resumen && (
                        <Text style={s.resumen} numberOfLines={1}>
                            {resumen}
                        </Text>
                    )}
                    <Ionicons
                        name={abierto ? 'chevron-up' : 'chevron-down'}
                        size={18}
                        color={atenuado ? '#ccc' : '#1FA9A6'}
                    />
                </TouchableOpacity>
            </View>

            {abierto && children}
        </View>
    );
}

const s = StyleSheet.create({
    wrapper: { marginTop: 20 },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginBottom: 8,
    },
    titulo: {
        fontSize: 12,
        fontWeight: '700',
        color: '#888',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    tituloAtenuado: { color: '#ccc' },
    derecha: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
        gap: 6,
        paddingVertical: 4,
    },
    resumen: {
        flexShrink: 1,
        fontSize: 12,
        color: '#888',
    },
});