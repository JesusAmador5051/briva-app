import {
    View, Text, StyleSheet, ScrollView,
    TouchableOpacity, Switch, Alert, ActivityIndicator, Image,
    NativeModules, TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useState, useEffect, useRef } from 'react';
import { esAppProtegida } from '../../constants/appsProtegidas';
import { useConfigStore } from '../../store/configStore';
import { updateBlockedApps } from '../../api/config';
import { AppPriorityLevel, BlockedAppItemDto } from '../../types/config.types';
import { useAppBlocker } from '../../hooks/useAppBlocker';
import PermisosBloqueoGuia from '../../components/PermisosBloqueoGuia';

const InstalledApps = NativeModules.InstalledApps;
//kotlin

const PRIORIDADES: { value: AppPriorityLevel; label: string; color: string; descripcion: string }[] = [
    { value: 'low', label: 'Baja', color: '#22C55E', descripcion: 'Se bloquean en modo estricto' },
    { value: 'medium', label: 'Media', color: '#F59E0B', descripcion: 'Se bloquean en modo normal y estricto' },
    { value: 'high', label: 'Alta', color: '#EF4444', descripcion: 'Se bloquean siempre' },
];

interface AppInstalada {
    appPackage: string;
    label: string;
    icon: string;
}

const normalizarBusqueda = (valor: string) =>
    valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export default function BlockedAppsScreen({ navigation }: any) {

    const blockedApps = useConfigStore((state) => state.blockedApps);
    const setBlockedApps = useConfigStore((state) => state.setBlockedApps);

    const safeInsets = useSafeAreaInsets();

    const {
        allPermissionsGranted,
        syncBlockedApps,
    } = useAppBlocker();

    const scrollRef = useRef<ScrollView>(null);

    const [appsInstaladas, setAppsInstaladas] = useState<AppInstalada[]>([]);
    const [cargandoApps, setCargandoApps] = useState(true);
    const [prioridadActiva, setPrioridadActiva] = useState<AppPriorityLevel>('low');
    const [busqueda, setBusqueda] = useState('');
    const termino = normalizarBusqueda(busqueda.trim());
    const appsVisibles = termino
        ? appsInstaladas.filter(app => normalizarBusqueda(app.label).includes(termino))
        : appsInstaladas;

    const [seleccionadas, setSeleccionadas] = useState<Map<string, AppPriorityLevel>>(
        new Map(
            blockedApps
                .filter((a) => !esAppProtegida(a.appPackage))
                .map((a) => [a.appPackage, a.priorityLevel])
        )
    );
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        const timer = setTimeout(async () => {
            try {
                if (!InstalledApps) { setCargandoApps(false); return; }
                const apps = await InstalledApps.getApps();
                const lista = apps
                    .map((a: any) => ({
                        appPackage: a.packageName,
                        label: a.appName,
                        icon: a.icon,
                    }))
                    .filter((a: any) =>
                        !a.appPackage.startsWith('com.android.') &&
                        !a.appPackage.startsWith('com.google.android.') &&
                        !esAppProtegida(a.appPackage)
                    )
                    .sort((a: any, b: any) => a.label.localeCompare(b.label));
                setAppsInstaladas(lista);
            } catch {
                setAppsInstaladas([]);
            } finally {
                setCargandoApps(false);
            }
        }, 50);

        return () => clearTimeout(timer);
    }, []);

    const toggleApp = (appPackage: string) => {
        setSeleccionadas((prev) => {
            const nuevo = new Map(prev);
            if (nuevo.has(appPackage)) {
                nuevo.delete(appPackage);
            } else {
                nuevo.set(appPackage, prioridadActiva);
            }
            return nuevo;
        });
    };

    const guardarConfirmado = async () => {
        setSaving(true);
        try {
            const apps: BlockedAppItemDto[] = Array.from(seleccionadas.entries()).map(
                ([appPackage, priorityLevel]) => ({ appPackage, priorityLevel })
            );
            const actualizadas = await updateBlockedApps(apps);
            setBlockedApps(actualizadas);
            await syncBlockedApps(Array.from(seleccionadas.keys()));

            Alert.alert('Listo', 'Apps bloqueadas actualizadas');
            navigation.goBack();
        } catch {
            Alert.alert('Error', 'No se pudo guardar la configuración');
        } finally {
            setSaving(false);
        }
    };

    const guardar = () => {
        if (!allPermissionsGranted && seleccionadas.size > 0) {
            Alert.alert(
                'Faltan permisos',
                'Puedes guardar tu lista, pero el bloqueo NO funcionará hasta que actives los permisos pendientes.',
                [
                    {
                        text: 'Activar permisos',
                        style: 'cancel',
                        onPress: () => scrollRef.current?.scrollTo({ y: 0, animated: true }),
                    },
                    { text: 'Guardar de todos modos', onPress: guardarConfirmado },
                ]
            );
            return;
        }
        guardarConfirmado();
    };

    return (
        <View style={{ flex: 1, backgroundColor: '#E8FFFF' }}>
            <View style={{ height: safeInsets.top, backgroundColor: '#fff' }} />

            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#1FA9A6" />
                </TouchableOpacity>
                <View>
                    <Text style={styles.headerTitulo}>
                        Bloqueo de <Text style={styles.headerTeal}>Apps</Text>
                    </Text>
                    <Text style={styles.headerSub}>Elige qué apps bloquear por prioridad</Text>
                </View>
            </View>

            <ScrollView
                ref={scrollRef}
                style={{ flex: 1 }}
                contentContainerStyle={{ padding: 16, paddingBottom: safeInsets.bottom + 80 }}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
            >
                <PermisosBloqueoGuia />

                <View style={styles.prioridadRow}>
                    {PRIORIDADES.map((p) => (
                        <TouchableOpacity
                            key={p.value}
                            style={[
                                styles.prioridadBtn,
                                prioridadActiva === p.value && {
                                    backgroundColor: p.color,
                                    borderColor: p.color,
                                },
                            ]}
                            onPress={() => setPrioridadActiva(p.value)}
                        >
                            <Text style={[
                                styles.prioridadBtnText,
                                prioridadActiva === p.value && { color: '#fff' },
                            ]}>
                                {p.label}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>

                <View style={styles.descripcionBox}>
                    <Ionicons name="warning-outline" size={14} color="#C85E02" />
                    <Text style={styles.descripcionText}>
                        {PRIORIDADES.find((p) => p.value === prioridadActiva)?.descripcion}
                    </Text>
                </View>

                <Text style={styles.seccionTitulo}>
                    Apps para prioridad {PRIORIDADES.find((p) => p.value === prioridadActiva)?.label.toLowerCase()}
                </Text>

                {!cargandoApps && appsInstaladas.length > 0 && (
                    <View style={styles.buscador}>
                        <Ionicons name="search-outline" size={20} color="#0F766E" />
                        <TextInput
                            style={styles.buscadorInput}
                            accessibilityLabel="Buscar apps"
                            placeholder="Buscar apps por nombre"
                            placeholderTextColor="#64748B"
                            value={busqueda}
                            onChangeText={setBusqueda}
                            autoCapitalize="none"
                            autoCorrect={false}
                            returnKeyType="search"
                        />
                        {!!busqueda && (
                            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Borrar búsqueda"
                                hitSlop={8} onPress={() => setBusqueda('')}>
                                <Ionicons name="close-circle" size={20} color="#64748B" />
                            </TouchableOpacity>
                        )}
                    </View>
                )}

                {cargandoApps ? (
                    <View style={styles.loadingBox}>
                        <ActivityIndicator size="large" color="#1FA9A6" />
                        <Text style={styles.loadingText}>Cargando apps instaladas...</Text>
                    </View>
                ) : appsVisibles.length === 0 ? (
                    <Text style={styles.sinResultados}>
                        {termino ? 'No encontramos apps con ese nombre.' : 'No hay apps disponibles para bloquear.'}
                    </Text>
                ) : (
                    <View style={styles.card}>
                        {appsVisibles.map((app, index) => {
                            const bloqueada = seleccionadas.has(app.appPackage);
                            const prioridadApp = seleccionadas.get(app.appPackage);
                            const esDiferentePrioridad = bloqueada && prioridadApp !== prioridadActiva;

                            return (
                                <View
                                    key={app.appPackage}
                                    style={[
                                        styles.appItem,
                                        index < appsVisibles.length - 1 && styles.itemBorder,
                                        esDiferentePrioridad && styles.appItemOtraPrioridad,
                                    ]}
                                >
                                    {app.icon ? (
                                        <Image
                                            source={{ uri: `data:image/png;base64,${app.icon}` }}
                                            style={styles.appIcono}
                                        />
                                    ) : (
                                        <View style={[styles.appIcono, { backgroundColor: '#ccc', alignItems: 'center', justifyContent: 'center' }]}>
                                            <Text style={styles.appIconoLetra}>
                                                {app.label.charAt(0).toUpperCase()}
                                            </Text>
                                        </View>
                                    )}

                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.appLabel}>{app.label}</Text>
                                        {esDiferentePrioridad && (
                                            <Text style={styles.appOtraPrioridad}>
                                                Bloqueada en prioridad {prioridadApp}
                                            </Text>
                                        )}
                                    </View>

                                    <Switch
                                        value={bloqueada}
                                        onValueChange={() => toggleApp(app.appPackage)}
                                        trackColor={{ false: '#ddd', true: '#1FA9A6' }}
                                        thumbColor={bloqueada ? '#fff' : '#f4f3f4'}
                                        disabled={esDiferentePrioridad}
                                    />
                                </View>
                            );
                        })}
                    </View>
                )}
            </ScrollView>

            <View style={[styles.footerBtn, { paddingBottom: safeInsets.bottom + 16 }]}>
                <TouchableOpacity
                    style={[styles.btnGuardar, saving && { opacity: 0.6 }]}
                    onPress={guardar}
                    disabled={saving}
                >
                    {saving
                        ? <ActivityIndicator color="#fff" />
                        : <Text style={styles.btnGuardarText}>Guardar configuración</Text>
                    }
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    buscador: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 12, marginBottom: 10, borderRadius: 12, borderWidth: 1, borderColor: '#B2E8E6', backgroundColor: '#fff' },
    buscadorInput: { flex: 1, minHeight: 44, color: '#0D1B3E', fontSize: 15 },
    sinResultados: { color: '#475569', textAlign: 'center', padding: 16 },
    header: {
        backgroundColor: '#fff',
        paddingHorizontal: 20,
        paddingVertical: 16,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        shadowColor: '#0D4F5C',
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 3,
        marginBottom: 8,
    },
    backBtn: { padding: 4 },
    headerTitulo: { fontSize: 22, fontWeight: '900', color: '#0D1B3E' },
    headerTeal: { color: '#1FA9A6' },
    headerSub: { fontSize: 12, color: '#888', marginTop: 2 },
    prioridadRow: { flexDirection: 'row', gap: 10, marginBottom: 10 },
    prioridadBtn: {
        flex: 1, paddingVertical: 10, borderRadius: 20,
        borderWidth: 1.5, borderColor: '#d0eef0',
        alignItems: 'center', backgroundColor: '#fff',
    },
    prioridadBtnText: { fontSize: 14, fontWeight: '700', color: '#555' },
    descripcionBox: {
        flexDirection: 'row', alignItems: 'center', gap: 6,
        backgroundColor: '#FEF9E7', borderColor: '#F59E0B',
        borderWidth: 1, borderRadius: 8, padding: 10, marginBottom: 16,
    },
    descripcionText: { fontSize: 12, color: '#C85E02', flex: 1 },
    seccionTitulo: {
        fontSize: 13, fontWeight: '700', color: '#0D1B3E',
        marginBottom: 8, textTransform: 'capitalize',
    },
    loadingBox: { alignItems: 'center', paddingVertical: 40, gap: 12 },
    loadingText: { color: '#888', fontSize: 14 },
    card: {
        backgroundColor: '#fff', borderRadius: 14,
        overflow: 'hidden', shadowColor: '#0D4F5C',
        shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
    },
    appItem: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12 },
    appItemOtraPrioridad: { opacity: 0.5 },
    itemBorder: { borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
    appIcono: { width: 40, height: 40, borderRadius: 10 },
    appIconoLetra: { color: '#fff', fontWeight: '900', fontSize: 18 },
    appLabel: { fontSize: 15, fontWeight: '600', color: '#333' },
    appOtraPrioridad: { fontSize: 11, color: '#aaa', marginTop: 2 },
    footerBtn: {
        position: 'absolute', bottom: 0, left: 0, right: 0,
        backgroundColor: '#fff', paddingHorizontal: 16,
        paddingTop: 12, borderTopWidth: 1, borderTopColor: '#e0e0e0',
    },
    btnGuardar: { backgroundColor: '#C85E02', borderRadius: 14, paddingVertical: 16, alignItems: 'center' },
    btnGuardarText: { color: '#fff', fontWeight: '800', fontSize: 16 },
});
