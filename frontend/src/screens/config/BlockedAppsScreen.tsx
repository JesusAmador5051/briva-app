import {
    View, Text, StyleSheet, ScrollView,
    TouchableOpacity, Switch, Alert, ActivityIndicator, Image,
    NativeModules,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useState, useEffect } from 'react';
import { useConfigStore } from '../../store/configStore';
import { updateBlockedApps } from '../../api/config';
import { AppPriorityLevel, BlockedAppItemDto } from '../../types/config.types';
import { useAppBlocker } from '../../hooks/useAppBlocker';

const InstalledApps = NativeModules.InstalledApps;

const PRIORIDADES: { value: AppPriorityLevel; label: string; color: string; descripcion: string }[] = [
    { value: 'low',    label: 'Baja',   color: '#22C55E', descripcion: 'Se bloquean en modo estricto' },
    { value: 'medium', label: 'Media',  color: '#F59E0B', descripcion: 'Se bloquean en modo normal y estricto' },
    { value: 'high',   label: 'Alta',   color: '#EF4444', descripcion: 'Se bloquean siempre' },
];

interface AppInstalada {
    appPackage: string;
    label: string;
    icon: string;
}

export default function BlockedAppsScreen({ navigation }: any) {
    const blockedApps    = useConfigStore((state) => state.blockedApps);
    const setBlockedApps = useConfigStore((state) => state.setBlockedApps);
    const safeInsets     = useSafeAreaInsets();

    const {
        allPermissionsGranted,
        openAccessibilitySettings,
        openOverlaySettings,
        syncBlockedApps,
    } = useAppBlocker();

    const [appsInstaladas, setAppsInstaladas] = useState<AppInstalada[]>([]);
    const [cargandoApps, setCargandoApps]     = useState(true);
    const [prioridadActiva, setPrioridadActiva] = useState<AppPriorityLevel>('low');
    const [seleccionadas, setSeleccionadas]     = useState<Map<string, AppPriorityLevel>>(
        new Map(blockedApps.map((a) => [a.appPackage, a.priorityLevel]))
    );
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        const cargarApps = async () => {
            try {
                if (!InstalledApps) {
                    setCargandoApps(false);
                    return;
                }
                const apps = await InstalledApps.getApps();
                const lista = apps
                    .map((a: any) => ({
                        appPackage: a.packageName,
                        label: a.appName,
                        icon: a.icon,
                    }))
                    .filter((a: any) =>
                        !a.appPackage.startsWith('com.android.') &&
                        !a.appPackage.startsWith('com.google.android.')
                    )
                    .sort((a: any, b: any) => a.label.localeCompare(b.label));
                setAppsInstaladas(lista);
            } catch (e) {
                console.warn('Error:', e);
                setAppsInstaladas([]);
            } finally {
                setCargandoApps(false);
            }
        };
        cargarApps();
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

    const guardar = async () => {
        setSaving(true);
        try {
            const apps: BlockedAppItemDto[] = Array.from(seleccionadas.entries()).map(
                ([appPackage, priorityLevel]) => ({ appPackage, priorityLevel })
            );

            // 1. Guardar en backend
            const actualizadas = await updateBlockedApps(apps);
            setBlockedApps(actualizadas);

            // 2. Sincronizar con el servicio nativo
            const packageNames = Array.from(seleccionadas.keys());
            await syncBlockedApps(packageNames);

            Alert.alert('Listo', 'Apps bloqueadas actualizadas');
            navigation.goBack();
        } catch {
            Alert.alert('Error', 'No se pudo guardar la configuración');
        } finally {
            setSaving(false);
        }
    };

    return (
        <View style={{ flex: 1, backgroundColor: '#E8FFFF' }}>
            <View style={{ height: safeInsets.top, backgroundColor: '#fff' }} />

            {/* Header */}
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
                style={{ flex: 1 }}
                contentContainerStyle={{ padding: 16, paddingBottom: safeInsets.bottom + 80 }}
                showsVerticalScrollIndicator={false}
            >
                {/* Banner de permisos — solo si faltan */}
                {!allPermissionsGranted && (
                    <View style={styles.permisoBanner}>
                        <Ionicons name="warning-outline" size={18} color="#C85E02" />
                        <View style={{ flex: 1 }}>
                            <Text style={styles.permisoBannerTitulo}>
                                Activa los permisos para bloquear apps
                            </Text>
                            <Text style={styles.permisoBannerDesc}>
                                Sin estos permisos el bloqueo no funcionará
                            </Text>
                        </View>
                    </View>
                )}

                {!allPermissionsGranted && (
                    <View style={[styles.card, { marginBottom: 16 }]}>
                        <TouchableOpacity
                            style={[styles.permisoRow, styles.itemBorder]}
                            onPress={openAccessibilitySettings}
                        >
                            <Ionicons name="accessibility-outline" size={20} color="#1FA9A6" />
                            <Text style={styles.permisoRowText}>1. Activar Accesibilidad</Text>
                            <Ionicons name="chevron-forward" size={18} color="#aaa" />
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={styles.permisoRow}
                            onPress={openOverlaySettings}
                        >
                            <Ionicons name="layers-outline" size={20} color="#1FA9A6" />
                            <Text style={styles.permisoRowText}>2. Mostrar encima de apps</Text>
                            <Ionicons name="chevron-forward" size={18} color="#aaa" />
                        </TouchableOpacity>
                    </View>
                )}

                {/* Selector de prioridad */}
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

                {/* Descripción */}
                <View style={styles.descripcionBox}>
                    <Ionicons name="warning-outline" size={14} color="#C85E02" />
                    <Text style={styles.descripcionText}>
                        {PRIORIDADES.find((p) => p.value === prioridadActiva)?.descripcion}
                    </Text>
                </View>

                <Text style={styles.seccionTitulo}>
                    Apps para prioridad {PRIORIDADES.find((p) => p.value === prioridadActiva)?.label.toLowerCase()}
                </Text>

                {/* Lista */}
                {cargandoApps ? (
                    <View style={styles.loadingBox}>
                        <ActivityIndicator size="large" color="#1FA9A6" />
                        <Text style={styles.loadingText}>Cargando apps instaladas...</Text>
                    </View>
                ) : (
                    <View style={styles.card}>
                        {appsInstaladas.map((app, index) => {
                            const bloqueada = seleccionadas.has(app.appPackage);
                            const prioridadApp = seleccionadas.get(app.appPackage);
                            const esDiferentePrioridad = bloqueada && prioridadApp !== prioridadActiva;

                            return (
                                <View
                                    key={app.appPackage}
                                    style={[
                                        styles.appItem,
                                        index < appsInstaladas.length - 1 && styles.itemBorder,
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

            {/* Botón guardar */}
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

    // Permisos
    permisoBanner: {
        flexDirection: 'row', alignItems: 'center', gap: 12,
        backgroundColor: '#FEF9E7', borderColor: '#F59E0B',
        borderWidth: 1, borderRadius: 12, padding: 14, marginBottom: 8,
    },
    permisoBannerTitulo: { fontSize: 14, fontWeight: '700', color: '#C85E02' },
    permisoBannerDesc: { fontSize: 12, color: '#C85E02', marginTop: 2 },
    permisoRow: {
        flexDirection: 'row', alignItems: 'center',
        padding: 16, gap: 12,
    },
    permisoRowText: { flex: 1, fontSize: 15, fontWeight: '600', color: '#333' },
});