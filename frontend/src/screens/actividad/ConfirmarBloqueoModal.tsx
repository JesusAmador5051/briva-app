import { useEffect, useState } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useConfigStore } from '../../store/configStore';
import { useAppBlocker } from '../../hooks/useAppBlocker';

interface Props {
    visible: boolean;
    inicio: Date;
    duracionMin: number;
    onCancelar: () => void;
    onConfirmar: () => void;
    onConfigurarApps: () => void;
}

const hora = (d: Date) =>
    d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: true });

export default function ConfirmarBloqueoModal({
    visible, inicio, duracionMin, onCancelar, onConfirmar, onConfigurarApps,
}: Props) {
    const blockedApps = useConfigStore((state) => state.blockedApps);
    const {
        isAccessibilityEnabled, canDrawOverlays, allPermissionsGranted,
        openAccessibilitySettings, openOverlaySettings, checkPermissions,
    } = useAppBlocker();

    const [entiendo, setEntiendo] = useState(false);

    useEffect(() => {
        if (visible) {
            setEntiendo(false);
            checkPermissions(); // por si el usuario ya los activó
        }
    }, [visible]);

    const fin = new Date(inicio.getTime() + duracionMin * 60 * 1000);
    const sinApps = blockedApps.length === 0;
    const puedeConfirmar = entiendo && !sinApps;

    const activarPermiso = () => {
        if (!isAccessibilityEnabled) openAccessibilitySettings();
        else if (!canDrawOverlays) openOverlaySettings();
    };

    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancelar}>
            <TouchableOpacity style={s.overlay} activeOpacity={1} onPress={onCancelar} />

            <View style={s.card}>
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
                    <Text style={s.titulo}>Activar bloqueo de apps</Text>

                    <View style={s.warningBox}>
                        <Ionicons name="warning-outline" size={20} color="#F59E0B" />
                        <Text style={s.warningText}>
                            De <Text style={s.bold}>{hora(inicio)}</Text> a <Text style={s.bold}>{hora(fin)}</Text> (
                            {duracionMin} min) no podrás abrir{' '}
                            <Text style={s.bold}>
                                {sinApps ? 'ninguna app' : `las ${blockedApps.length} apps`}
                            </Text>{' '}
                            de tu lista de bloqueo.
                        </Text>
                    </View>

                    {sinApps ? (
                        <View style={s.avisoRojo}>
                            <Text style={s.avisoRojoText}>
                                Tu lista de apps bloqueadas está vacía, así que no se bloquearía nada.
                                Configúrala primero.
                            </Text>
                            <TouchableOpacity style={s.btnLink} onPress={onConfigurarApps}>
                                <Text style={s.btnLinkText}>Configurar apps</Text>
                            </TouchableOpacity>
                        </View>
                    ) : (
                        <>
                            <Text style={s.nota}>
                                Revisa que la lista no incluya apps que necesites para trabajar o estudiar
                                (WhatsApp, correo, navegador, etc.). Se libera al terminar el tiempo o al
                                completar la actividad.
                            </Text>
                            <TouchableOpacity onPress={onConfigurarApps}>
                                <Text style={s.btnLinkText}>Ver / editar mi lista de apps</Text>
                            </TouchableOpacity>
                        </>
                    )}

                    {!allPermissionsGranted && (
                        <View style={s.avisoNaranja}>
                            <Text style={s.avisoNaranjaText}>
                                Faltan permisos del sistema: el bloqueo no funcionará hasta activarlos.
                            </Text>
                            <TouchableOpacity style={s.btnLink} onPress={activarPermiso}>
                                <Text style={s.btnLinkText}>Activar permisos</Text>
                            </TouchableOpacity>
                        </View>
                    )}

                    {/* Confirmación extra */}
                    <TouchableOpacity
                        style={s.checkRow}
                        onPress={() => setEntiendo((v) => !v)}
                        activeOpacity={0.7}
                        disabled={sinApps}
                    >
                        <Ionicons
                            name={entiendo ? 'checkbox' : 'square-outline'}
                            size={24}
                            color={sinApps ? '#ccc' : '#1FA9A6'}
                        />
                        <Text style={s.checkText}>
                            Entiendo que no podré abrir esas apps mientras dure la actividad.
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[s.btnConfirmar, !puedeConfirmar && s.btnConfirmarOff]}
                        onPress={onConfirmar}
                        disabled={!puedeConfirmar}
                    >
                        <Text style={s.btnConfirmarText}>Activar bloqueo</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={s.btnCancelar} onPress={onCancelar}>
                        <Text style={s.btnCancelarText}>Cancelar</Text>
                    </TouchableOpacity>
                </ScrollView>
            </View>
        </Modal>
    );
}

const s = StyleSheet.create({
    overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)' },
    card: {
        position: 'absolute', top: '10%', left: 24, right: 24, maxHeight: '80%',
        backgroundColor: '#fff', borderRadius: 24, padding: 22,
        shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 20, elevation: 12,
    },
    titulo: { fontSize: 22, fontWeight: '900', color: '#0D1B3E', textAlign: 'center' },
    warningBox: {
        flexDirection: 'row', alignItems: 'flex-start', gap: 8,
        backgroundColor: '#FEF9E7', borderRadius: 12, padding: 12,
        borderWidth: 1.5, borderColor: '#FDE68A',
    },
    warningText: { flex: 1, fontSize: 13, color: '#333', lineHeight: 20 },
    bold: { fontWeight: '800' },
    nota: { fontSize: 12, color: '#666', lineHeight: 18 },
    avisoRojo: { backgroundColor: '#FEF2F2', borderRadius: 12, padding: 12, gap: 6, borderWidth: 1, borderColor: '#FECACA' },
    avisoRojoText: { fontSize: 12, color: '#B91C1C', lineHeight: 18 },
    avisoNaranja: { backgroundColor: '#FFF4E6', borderRadius: 12, padding: 12, gap: 6, borderWidth: 1, borderColor: '#FFCC80' },
    avisoNaranjaText: { fontSize: 12, color: '#C85E02', lineHeight: 18 },
    btnLink: { alignSelf: 'flex-start' },
    btnLinkText: { color: '#1FA9A6', fontWeight: '700', fontSize: 13 },
    checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 },
    checkText: { flex: 1, fontSize: 13, color: '#333', fontWeight: '600', lineHeight: 18 },
    btnConfirmar: { backgroundColor: '#C85E02', borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
    btnConfirmarOff: { backgroundColor: '#CBD5E1' },
    btnConfirmarText: { color: '#fff', fontWeight: '800', fontSize: 15 },
    btnCancelar: { backgroundColor: '#E8FFFF', borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
    btnCancelarText: { color: '#1FA9A6', fontWeight: '700', fontSize: 15 },
});