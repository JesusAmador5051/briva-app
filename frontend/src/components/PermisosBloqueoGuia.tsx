import { useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert, AppState, Linking, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppBlocker } from '../hooks/useAppBlocker';

type PermisoId = 'accessibility' | 'overlay';

const INFO: Record<PermisoId, { titulo: string; para: string; ruta: string; faltaMsg: string }> = {
    accessibility: {
        titulo: '2. Servicio de Accesibilidad',
        para: 'Permite a BRIVA detectar cuándo abres una app bloqueada.',
        ruta: 'Se abrirá Ajustes > Accesibilidad. Busca «BRIVA - Bloqueo de Apps» (puede estar en "Apps instaladas" o "Servicios descargados") y actívalo.',
        faltaMsg:
            'No se activó la Accesibilidad de BRIVA. Entra a Ajustes > Accesibilidad, busca «BRIVA - Bloqueo de Apps» y actívalo. Sin esto el bloqueo no funcionará.',
    },
    overlay: {
        titulo: '3. Mostrar encima de otras apps',
        para: 'Permite mostrar la pantalla de bloqueo sobre la app que intentas abrir.',
        ruta: 'Se abrirá la pantalla de BRIVA. Activa «Permitir mostrar sobre otras apps».',
        faltaMsg:
            'No se activó el permiso «Mostrar encima de otras apps». Ábrelo de nuevo y activa el interruptor de BRIVA. Sin esto el bloqueo no funcionará.',
    },
};

interface Props {
    // En Perfil conviene ocultarlo cuando todo está listo
    ocultarSiCompleto?: boolean;
}

export default function PermisosBloqueoGuia({ ocultarSiCompleto = false }: Props) {
    const [ajustesRevisados, setAjustesRevisados] = useState(false);
    const {
        isAccessibilityEnabled,
        requiresOverlayPermission,
        blockingPermissionMode,
        canDrawOverlays,
        permisosCargados,
        openAccessibilitySettings,
        openOverlaySettings,
        checkPermissions,
    } = useAppBlocker();
    const modoPermiso = useRef(blockingPermissionMode);
    modoPermiso.current = blockingPermissionMode;

    // Qué permiso fue a configurar el usuario (para verificarlo al regresar)
    const esperando = useRef<PermisoId | null>(null);

    useEffect(() => {
        const sub = AppState.addEventListener('change', async (estado) => {
            if (estado !== 'active' || !esperando.current) return;
            const intento = esperando.current;
            esperando.current = null;

            const res = await checkPermissions();
            if (!res) return;

            const concedido = intento === 'accessibility' ? res.accessibility : res.overlays;
            if (!concedido) {
                Alert.alert('Permiso pendiente', intento === 'accessibility' && modoPermiso.current === 'usage'
                    ? 'Activa el acceso de uso de BRIVA para detectar las apps seleccionadas.'
                    : INFO[intento].faltaMsg, [
                    { text: 'Ahora no', style: 'cancel' },
                    { text: 'Abrir de nuevo', onPress: () => abrir(intento) },
                ]);
            }
        });
        return () => sub.remove();
    }, []);

    const abrir = async (id: PermisoId) => {
        try {
            esperando.current = id;
            if (id === 'accessibility') await openAccessibilitySettings();
            else await openOverlaySettings();
        } catch {
            esperando.current = null;
            Alert.alert('Error', 'No se pudieron abrir los ajustes. Búscalos en Ajustes > Apps > BRIVA.');
        }
    };

    if (!permisosCargados) return null;

    const estado: Record<PermisoId, boolean> = {
        accessibility: isAccessibilityEnabled,
        overlay: canDrawOverlays,
    };
    const permisos: PermisoId[] = requiresOverlayPermission ? ['accessibility', 'overlay'] : ['accessibility'];
    const concedidos = permisos.filter(id => estado[id]).length;
    const completo = concedidos === permisos.length;
    const usaAccesoDeUso = blockingPermissionMode === 'usage';
    const requiereRevision = !usaAccesoDeUso && Platform.OS === 'android' && Number(Platform.Version) >= 33;
    const informacion: typeof INFO = usaAccesoDeUso ? {
        accessibility: {
            titulo: '1. Acceso de uso',
            para: 'Permite detectar qué app abres para aplicar el bloqueo que elegiste. Briva consulta los eventos recientes de uso en el teléfono.',
            ruta: 'Busca BRIVA en Acceso de uso y activa «Permitir acceso de uso».',
            faltaMsg: 'Activa el acceso de uso de BRIVA para detectar las apps seleccionadas.',
        },
        overlay: { ...INFO.overlay, titulo: '2. Mostrar encima de otras apps' },
    } : INFO;
    const mostrarPermisos = ajustesRevisados || isAccessibilityEnabled || !requiereRevision;

    if (completo && ocultarSiCompleto) return null;

    if (completo) {
        return (
            <View style={s.okBanner}>
                <Ionicons name="checkmark-circle" size={20} color="#16A34A" />
                <Text style={s.okText}>Permisos listos: el bloqueo de apps está habilitado.</Text>
            </View>
        );
    }

    return (
        <View style={s.wrapper}>
            <View style={s.banner}>
                <Ionicons name="warning-outline" size={18} color="#C85E02" />
                <View style={{ flex: 1 }}>
                    <Text style={s.bannerTitulo}>Configura el bloqueo de apps</Text>
                    <Text style={s.bannerDesc}>
                        Autoriza el acceso indicado para activar el bloqueo de apps.
                    </Text>
                </View>
            </View>

            {requiereRevision && (
                <View style={[s.paso, mostrarPermisos && s.pasoOk]}>
                    <Text style={s.pasoTitulo}>1. Revisar ajustes restringidos</Text>
                    {mostrarPermisos ? (
                        <>
                            <Text style={s.pasoPara}>{isAccessibilityEnabled
                                ? 'Accesibilidad está activa.'
                                : 'Revisión confirmada por ti. Comprueba Accesibilidad en el siguiente paso.'}</Text>
                            <TouchableOpacity accessibilityRole="button" onPress={() => Linking.openSettings()}>
                                <Text style={s.btnVolver}>Abrir ficha de Briva</Text>
                            </TouchableOpacity>
                        </>
                    ) : (
                    <>
                    <Text style={s.pasoPara}>
                        Android puede restringir Accesibilidad en apps instaladas desde un archivo APK.
                        Este acceso permite a Briva detectar las apps que elegiste bloquear.
                    </Text>
                    <Text style={s.pasoRuta}>
                        Abre la ficha de Briva, toca ⋮ y busca «Permitir ajustes restringidos».
                        Si aparece, revisa el aviso de Android y autorízalo si confías en Briva.
                        Si la opción no aparece, continúa y comprueba Accesibilidad.
                    </Text>
                    <TouchableOpacity style={s.btnAbrir} accessibilityRole="button"
                        onPress={() => Linking.openSettings().catch(() =>
                            Alert.alert('Abre Ajustes', 'Ve a Ajustes > Apps > BRIVA para revisar los ajustes restringidos.'))}>
                        <Ionicons name="settings-outline" size={16} color="#fff" />
                        <Text style={s.btnAbrirText}>Abrir ficha de Briva</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={s.btnAbrir} accessibilityRole="button" onPress={() => setAjustesRevisados(true)}>
                        <Text style={s.btnAbrirText}>Ya revisé, continuar</Text>
                    </TouchableOpacity>
                    <Text style={s.tip}>La revisión se confirma manualmente. Briva comprobará los permisos en los siguientes pasos.</Text>
                    </>
                    )}
                </View>
            )}
            {mostrarPermisos && permisos.map((id) => {
                const ok = estado[id];
                const info = informacion[id];
                return (
                    <View key={id} style={[s.paso, ok && s.pasoOk]}>
                        <View style={s.pasoTop}>
                            <Ionicons
                                name={ok ? 'checkmark-circle' : 'ellipse-outline'}
                                size={22}
                                color={ok ? '#16A34A' : '#F59E0B'}
                            />
                            <Text style={s.pasoTitulo}>{info.titulo}</Text>
                            <View style={[s.chip, ok ? s.chipOk : s.chipPendiente]}>
                                <Text style={[s.chipText, { color: ok ? '#15803D' : '#B45309' }]}>
                                    {ok ? 'Concedido' : 'Pendiente'}
                                </Text>
                            </View>
                        </View>

                        {!ok && (
                            <>
                                <Text style={s.pasoPara}>{info.para}</Text>
                                <Text style={s.pasoRuta}>{info.ruta}</Text>
                                <TouchableOpacity style={s.btnAbrir} onPress={() => abrir(id)}>
                                    <Ionicons name="settings-outline" size={16} color="#fff" />
                                    <Text style={s.btnAbrirText}>Abrir ajustes</Text>
                                </TouchableOpacity>
                            </>
                        )}
                    </View>
                );
            })}

            {!usaAccesoDeUso && !isAccessibilityEnabled && (
                <View>
                <Text style={s.tip}>
                    Tip: si el interruptor aparece en gris, ve a Ajustes &gt; Apps &gt; BRIVA, toca ⋮ y elige
                    «Permitir ajustes restringidos»; luego vuelve a intentarlo.
                </Text>
                {mostrarPermisos && <TouchableOpacity accessibilityRole="button" onPress={() => setAjustesRevisados(false)}>
                    <Text style={s.btnVolver}>Volver a revisar ajustes restringidos</Text>
                </TouchableOpacity>}
                </View>
            )}
        </View>
    );
}

const s = StyleSheet.create({
    btnVolver: { color: '#0F766E', fontWeight: '700', paddingVertical: 12 },
    wrapper: { gap: 10, marginBottom: 16 },
    banner: {
        flexDirection: 'row', alignItems: 'center', gap: 12,
        backgroundColor: '#FEF9E7', borderColor: '#F59E0B',
        borderWidth: 1, borderRadius: 12, padding: 14,
    },
    bannerTitulo: { fontSize: 14, fontWeight: '700', color: '#C85E02' },
    bannerDesc: { fontSize: 12, color: '#92400E', marginTop: 2 },
    paso: {
        backgroundColor: '#fff', borderRadius: 14, padding: 14, gap: 8,
        borderWidth: 1.5, borderColor: '#FDE68A',
    },
    pasoOk: { borderColor: '#BBF7D0', backgroundColor: '#F0FDF4' },
    pasoTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    pasoTitulo: { flex: 1, fontSize: 14, fontWeight: '700', color: '#0D1B3E' },
    chip: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 },
    chipOk: { backgroundColor: '#DCFCE7' },
    chipPendiente: { backgroundColor: '#FEF3C7' },
    chipText: { fontSize: 11, fontWeight: '700' },
    pasoPara: { fontSize: 13, color: '#333' },
    pasoRuta: { fontSize: 12, color: '#666', lineHeight: 18 },
    btnAbrir: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
        backgroundColor: '#C85E02', borderRadius: 10, paddingVertical: 10,
    },
    btnAbrirText: { color: '#fff', fontWeight: '700', fontSize: 14 },
    tip: { fontSize: 11, color: '#888', fontStyle: 'italic', lineHeight: 16 },
    okBanner: {
        flexDirection: 'row', alignItems: 'center', gap: 10,
        backgroundColor: '#F0FDF4', borderColor: '#BBF7D0',
        borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 16,
    },
    okText: { flex: 1, fontSize: 13, fontWeight: '600', color: '#15803D' },
});
