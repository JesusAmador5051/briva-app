import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    ActivityIndicator,
    RefreshControl,
} from 'react-native';
import { useState, useEffect, useCallback } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
    getGamificacionSummary,
    getHistorial,
    GamificacionSummary,
    HistorialEntry,
} from '../../api/gamificacion';

// ── Helpers ───────────────────────────────────────────────────────────────────
const DIAS = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'HOY'];

// Nivel basado en XP
const getNivel = (xp: number) => {
    const niveles = [
        { nivel: 1, min: 0,    max: 500  },
        { nivel: 2, min: 500,  max: 1000 },
        { nivel: 3, min: 1000, max: 2000 },
        { nivel: 4, min: 2000, max: 3500 },
        { nivel: 5, min: 3500, max: 5000 },
        { nivel: 6, min: 5000, max: 8000 },
        { nivel: 7, min: 8000, max: 12000},
    ];
    const found = niveles.find(n => xp >= n.min && xp < n.max) ?? niveles[niveles.length - 1];
    return found;
};

const formatFecha = (iso: string) => {
    const d = new Date(iso);
    const hoy = new Date();
    const ayer = new Date();
    ayer.setDate(hoy.getDate() - 1);

    const mismodia = (a: Date, b: Date) =>
        a.getDate() === b.getDate() && a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear();

    const hora = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

    if (mismodia(d, hoy)) return `Hoy · ${hora}`;
    if (mismodia(d, ayer)) return `Ayer · ${hora}`;

    return `${d.getDate()}/${d.getMonth() + 1} · ${hora}`;
};

// ── Tab selector ──────────────────────────────────────────────────────────────
type TabType = 'historial' | 'semana';

// ── Componente principal ──────────────────────────────────────────────────────
export default function ProgresoScreen() {
    const insets = useSafeAreaInsets();

    const [summary, setSummary] = useState<GamificacionSummary | null>(null);
    const [historial, setHistorial] = useState<HistorialEntry[]>([]);
    const [historialTotal, setHistorialTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [tab, setTab] = useState<TabType>('historial');

    const cargarDatos = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        try {
            const [sum, hist] = await Promise.all([
                getGamificacionSummary(),
                getHistorial(1, 10),
            ]);
            setSummary(sum);
            setHistorial(hist.data);
            setHistorialTotal(hist.total);
            setPage(1);
        } catch {}
        finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => { cargarDatos(); }, []);

    const cargarMas = async () => {
        if (loadingMore || historial.length >= historialTotal) return;
        setLoadingMore(true);
        try {
            const res = await getHistorial(page + 1, 10);
            setHistorial(prev => [...prev, ...res.data]);
            setPage(prev => prev + 1);
        } catch {}
        finally { setLoadingMore(false); }
    };

    const nivel = summary ? getNivel(summary.xp) : null;
    const progreso = nivel && summary
        ? (summary.xp - nivel.min) / (nivel.max - nivel.min)
        : 0;

    // Simular racha semanal basada en currentStreak
    const rachasSemana = DIAS.map((_, i) => {
        if (!summary) return false;
        const diasDesdeHoy = DIAS.length - 1 - i;
        return diasDesdeHoy < summary.currentStreak;
    });

    return (
        <View style={[s.container, { paddingTop: insets.top }]}>
            {/* ── Header ── */}
            <View style={s.header}>
                <Text style={s.headerTitle}>
                    Panel <Text style={{ color: '#1FA9A6' }}>XP</Text>
                </Text>
                <Text style={s.headerSub}>Tu progreso acumulado</Text>
            </View>

            {loading ? (
                <View style={s.centered}>
                    <ActivityIndicator color="#1FA9A6" size="large" />
                </View>
            ) : !summary?.rewardsEnabled ? (
                <View style={s.centered}>
                    <Ionicons name="game-controller-outline" size={52} color="#ccc" />
                    <Text style={s.emptyTitle}>Gamificación desactivada</Text>
                    <Text style={s.emptySub}>Actívala desde tu Perfil para ganar XP</Text>
                </View>
            ) : (
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ paddingBottom: 32, paddingHorizontal: 16 }}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={() => { setRefreshing(true); cargarDatos(true); }}
                            tintColor="#1FA9A6"
                        />
                    }
                >
                    {/* ── Cards XP y Racha ── */}
                    <View style={s.statsRow}>
                        <View style={[s.statCard, s.statCardTeal]}>
                            <Text style={s.statCardLabel}>Total XP</Text>
                            <Text style={s.statCardValor}>{summary?.xp ?? 0} XP</Text>
                        </View>
                        <View style={[s.statCard, s.statCardOrange]}>
                            <Text style={[s.statCardLabel, { color: '#C85E02' }]}>Racha</Text>
                            <Text style={[s.statCardValor, { color: '#C85E02' }]}>
                                {summary?.currentStreak ?? 0} DÍAS
                            </Text>
                        </View>
                    </View>

                    {/* ── Barra de nivel ── */}
                    {nivel && (
                        <View style={s.nivelCard}>
                            <View style={s.nivelBarBg}>
                                <View style={[s.nivelBarFill, { width: `${Math.min(progreso * 100, 100)}%` }]} />
                            </View>
                            <Text style={s.nivelLabel}>
                                Nivel {nivel.nivel}  ·  {summary?.xp} / {nivel.max}
                            </Text>
                        </View>
                    )}

                    {/* ── Racha de esta semana ── */}
                    <Text style={s.seccionTitulo}>Racha de esta semana</Text>
                    <View style={s.rachaRow}>
                        {DIAS.map((dia, i) => {
                            const activo = rachasSemana[i];
                            const esHoy = i === DIAS.length - 1;
                            return (
                                <View key={dia} style={s.rachaItem}>
                                    <View style={[
                                        s.rachaCirulo,
                                        activo && s.rachaCirculoActivo,
                                        esHoy && s.rachaCirculoHoy,
                                    ]}>
                                        {activo && !esHoy && (
                                            <Ionicons name="checkmark" size={14} color="#1FA9A6" />
                                        )}
                                        {esHoy && (
                                            <Ionicons name="star" size={12} color="#C85E02" />
                                        )}
                                    </View>
                                    <Text style={[s.rachaDia, esHoy && { color: '#C85E02', fontWeight: '700' }]}>
                                        {dia}
                                    </Text>
                                </View>
                            );
                        })}
                    </View>

                    {/* ── Tabs ── */}
                    <View style={s.tabsRow}>
                        <TouchableOpacity
                            style={[s.tabBtn, tab === 'historial' && s.tabBtnActivo]}
                            onPress={() => setTab('historial')}
                        >
                            <Text style={[s.tabText, tab === 'historial' && s.tabTextActivo]}>
                                Historial XP
                            </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[s.tabBtn, tab === 'semana' && s.tabBtnActivo]}
                            onPress={() => setTab('semana')}
                        >
                            <Text style={[s.tabText, tab === 'semana' && s.tabTextActivo]}>
                                Esta semana
                            </Text>
                        </TouchableOpacity>
                    </View>

                    {/* ── Contenido del tab ── */}
                    {tab === 'historial' ? (
                        <>
                            {historial.length === 0 ? (
                                <View style={s.centered}>
                                    <Text style={s.emptySub}>Aún no hay actividades completadas</Text>
                                </View>
                            ) : (
                                historial.map((item) => (
                                    <HistorialCard key={item.activityId} item={item} />
                                ))
                            )}

                            {historial.length < historialTotal && (
                                <TouchableOpacity
                                    style={s.verMasBtn}
                                    onPress={cargarMas}
                                    disabled={loadingMore}
                                >
                                    {loadingMore
                                        ? <ActivityIndicator color="#1FA9A6" size="small" />
                                        : <Text style={s.verMasText}>Ver más</Text>
                                    }
                                </TouchableOpacity>
                            )}
                        </>
                    ) : (
                        // Tab "Esta semana" — actividades de los últimos 7 días
                        <>
                            {historial
                                .filter(item => {
                                    const hace7dias = new Date();
                                    hace7dias.setDate(hace7dias.getDate() - 7);
                                    return new Date(item.completedAt) >= hace7dias;
                                })
                                .length === 0 ? (
                                <View style={[s.centered, { marginTop: 24 }]}>
                                    <Text style={s.emptySub}>Sin actividades esta semana</Text>
                                </View>
                            ) : (
                                historial
                                    .filter(item => {
                                        const hace7dias = new Date();
                                        hace7dias.setDate(hace7dias.getDate() - 7);
                                        return new Date(item.completedAt) >= hace7dias;
                                    })
                                    .map(item => <HistorialCard key={item.activityId} item={item} />)
                            )}
                        </>
                    )}
                </ScrollView>
            )}
        </View>
    );
}

// ── Tarjeta de historial ──────────────────────────────────────────────────────
function HistorialCard({ item }: { item: HistorialEntry }) {
    const tags: string[] = [];
    if (item.xpBreakdown) {
        if (item.xpBreakdown.verification > 0) tags.push('Foto');
        if (item.xpBreakdown.questions > 0) tags.push('Preguntas');
        if (item.xpBreakdown.pomodoro > 0) tags.push('Pomodoro');
    }

    return (
        <View style={s.histCard}>
            <View style={{ flex: 1 }}>
                <View style={s.histTop}>
                    <Text style={s.histTitulo} numberOfLines={1}>{item.title}</Text>
                    <Text style={s.histFecha}>{formatFecha(item.completedAt)}</Text>
                </View>
                {tags.length > 0 && (
                    <View style={s.tagsRow}>
                        {tags.map(tag => (
                            <View key={tag} style={s.tag}>
                                <Text style={s.tagText}>{tag}</Text>
                            </View>
                        ))}
                    </View>
                )}
            </View>
            <Text style={s.xpValor}>+{item.xpEarned}</Text>
        </View>
    );
}

// ── Estilos ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F0FAFA' },
    header: {
        backgroundColor: '#fff',
        paddingHorizontal: 20,
        paddingTop: 12,
        paddingBottom: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#e5e7eb',
    },
    headerTitle: { fontSize: 32, fontWeight: '900', color: '#0D1B3E' },
    headerSub: { fontSize: 13, color: '#888', marginTop: 2 },
    centered: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 48,
        gap: 10,
    },
    emptyTitle: { fontSize: 17, fontWeight: '700', color: '#0D1B3E' },
    emptySub: { fontSize: 13, color: '#aaa', textAlign: 'center' },

    // Stats
    statsRow: { flexDirection: 'row', gap: 12, marginTop: 16, marginBottom: 12 },
    statCard: {
        flex: 1, borderRadius: 16, padding: 16,
        shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
    },
    statCardTeal: { backgroundColor: '#E0F7F7', borderWidth: 1.5, borderColor: '#1FA9A6' },
    statCardOrange: { backgroundColor: '#FFF4E6', borderWidth: 1.5, borderColor: '#F59E0B' },
    statCardLabel: { fontSize: 12, fontWeight: '700', color: '#1FA9A6', marginBottom: 4 },
    statCardValor: { fontSize: 22, fontWeight: '900', color: '#1FA9A6' },

    // Nivel
    nivelCard: {
        backgroundColor: '#fff', borderRadius: 14, padding: 14,
        marginBottom: 16, gap: 8,
        shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6, elevation: 1,
    },
    nivelBarBg: {
        height: 10, backgroundColor: '#E5E7EB', borderRadius: 8, overflow: 'hidden',
    },
    nivelBarFill: {
        height: '100%', backgroundColor: '#1FA9A6', borderRadius: 8,
    },
    nivelLabel: { fontSize: 12, color: '#888', textAlign: 'center', fontWeight: '600' },

    // Racha semanal
    seccionTitulo: {
        fontSize: 14, fontWeight: '700', color: '#0D1B3E',
        marginBottom: 12,
    },
    rachaRow: {
        flexDirection: 'row', justifyContent: 'space-between',
        backgroundColor: '#fff', borderRadius: 14, padding: 16,
        marginBottom: 16,
        shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6, elevation: 1,
    },
    rachaItem: { alignItems: 'center', gap: 6 },
    rachaCirulo: {
        width: 34, height: 34, borderRadius: 17,
        backgroundColor: '#F3F4F6',
        borderWidth: 1.5, borderColor: '#E5E7EB',
        alignItems: 'center', justifyContent: 'center',
    },
    rachaCirculoActivo: {
        backgroundColor: '#E0F7F7', borderColor: '#1FA9A6',
    },
    rachaCirculoHoy: {
        backgroundColor: '#FFF4E6', borderColor: '#F59E0B',
    },
    rachaDia: { fontSize: 10, color: '#888', fontWeight: '600' },

    // Tabs
    tabsRow: {
        flexDirection: 'row',
        backgroundColor: '#fff',
        borderRadius: 14,
        padding: 4,
        marginBottom: 12,
        shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6, elevation: 1,
    },
    tabBtn: {
        flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10,
    },
    tabBtnActivo: { backgroundColor: '#0D1B3E' },
    tabText: { fontSize: 13, fontWeight: '700', color: '#888' },
    tabTextActivo: { color: '#fff' },

    // Historial card
    histCard: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: '#fff', borderRadius: 14,
        padding: 14, marginBottom: 10, gap: 12,
        shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6, elevation: 1,
        borderWidth: 1, borderColor: '#F3F4F6',
    },
    histTop: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
    histTitulo: { fontSize: 14, fontWeight: '700', color: '#0D1B3E', flex: 1 },
    histFecha: { fontSize: 11, color: '#aaa' },
    tagsRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
    tag: {
        backgroundColor: '#E0F7F7', borderRadius: 8,
        paddingHorizontal: 8, paddingVertical: 3,
    },
    tagText: { fontSize: 11, color: '#1FA9A6', fontWeight: '600' },
    xpValor: { fontSize: 18, fontWeight: '900', color: '#1FA9A6' },

    // Ver más
    verMasBtn: { alignItems: 'center', paddingVertical: 14 },
    verMasText: { color: '#1FA9A6', fontWeight: '700', fontSize: 13 },
});