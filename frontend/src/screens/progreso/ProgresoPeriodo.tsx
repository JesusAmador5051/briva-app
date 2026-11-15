import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { getHistorial, type HistorialEntry } from '../../api/gamificacion';

const FUENTES = [
    { id: 'verification', label: 'Verificación', color: '#0F766E' },
    { id: 'questions', label: 'Respuestas', color: '#1FA9A6' },
    { id: 'pomodoro', label: 'Pomodoro', color: '#C85E02' },
    { id: 'otros', label: 'Otros puntos', color: '#475569' },
] as const;
type Fuente = typeof FUENTES[number]['id'];
type Rango = { inicio: Date; fin: Date };

function diaLocal(fecha: Date, desplazamiento = 0) {
    return new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate() + desplazamiento);
}

function numeroDia(fecha: Date) {
    return Date.UTC(fecha.getFullYear(), fecha.getMonth(), fecha.getDate()) / 86400000;
}

function puntos(item: HistorialEntry, fuente: Fuente) {
    const desglose = item.xpBreakdown;
    if (fuente !== 'otros') return desglose?.[fuente] ?? 0;
    return Math.max(0, item.xpEarned - (desglose?.verification ?? 0) - (desglose?.questions ?? 0) - (desglose?.pomodoro ?? 0));
}

const fechaCorta = (fecha: Date) => fecha.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });

export default function ProgresoPeriodo({ revision }: { revision: number }) {
    const hoy = diaLocal(new Date());
    const [rango, setRango] = useState<Rango>(() => ({ inicio: diaLocal(hoy, -6), fin: hoy }));
    const [selector, setSelector] = useState<keyof Rango | null>(null);
    const [estado, setEstado] = useState<'cargando' | 'listo' | 'error'>('cargando');
    const [items, setItems] = useState<HistorialEntry[]>([]);
    const [seleccion, setSeleccion] = useState<Fuente | null>(null);
    const [visibles, setVisibles] = useState(5);
    const [reintento, setReintento] = useState(0);

    useEffect(() => {
        let activo = true;
        const cargar = async () => {
            setEstado('cargando');
            const inicio = rango.inicio.getTime();
            const fin = diaLocal(rango.fin, 1).getTime();
            const registros = new Map<string, HistorialEntry>();
            const limite = 100;
            try {
                for (let pagina = 1; activo; pagina++) {
                    const { data, total } = await getHistorial(pagina, limite);
                    if (!activo) return;
                    for (const item of data) {
                        const fecha = new Date(item.completedAt).getTime();
                        if (fecha >= inicio && fecha < fin) registros.set(item.activityId, item);
                    }
                    if (!data.length || pagina * limite >= total || new Date(data[data.length - 1].completedAt).getTime() < inicio) break;
                }
                if (!activo) return;
                setItems([...registros.values()]);
                setEstado('listo');
            } catch {
                if (activo) setEstado('error');
            }
        };
        void cargar();
        return () => { activo = false; };
    }, [rango, revision, reintento]);

    const totales = useMemo(() => FUENTES.map(fuente => ({
        ...fuente,
        total: items.reduce((suma, item) => suma + puntos(item, fuente.id), 0),
    })).filter(fuente => fuente.id !== 'otros' || fuente.total > 0), [items]);
    const maximo = Math.max(1, ...totales.map(fuente => fuente.total));
    const detalle = seleccion ? items.filter(item => puntos(item, seleccion) > 0) : items;

    const cambiarRango = (nuevo: Rango) => {
        if (nuevo.inicio > nuevo.fin || nuevo.fin > hoy) return;
        setEstado('cargando');
        setSeleccion(null);
        setVisibles(5);
        setRango(nuevo);
    };

    const moverPeriodo = (direccion: -1 | 1) => {
        const dias = numeroDia(rango.fin) - numeroDia(rango.inicio) + 1;
        const desplazado = diaLocal(rango.fin, dias * direccion);
        const fin = desplazado > hoy ? hoy : desplazado;
        cambiarRango({
            inicio: diaLocal(fin, 1 - dias),
            fin,
        });
    };

    return (
        <View style={s.card}>
            <View style={s.fila}>
                <TouchableOpacity style={s.flecha} accessibilityRole="button" accessibilityLabel="Periodo anterior" onPress={() => moverPeriodo(-1)}>
                    <Ionicons name="chevron-back" size={20} color="#0F766E" />
                </TouchableOpacity>
                <View style={s.fechas}>
                    {(['inicio', 'fin'] as const).map(campo => (
                        <TouchableOpacity key={campo} style={s.fecha} accessibilityRole="button"
                            accessibilityLabel={`${campo === 'inicio' ? 'Fecha de inicio' : 'Fecha de fin'}: ${fechaCorta(rango[campo])}`}
                            onPress={() => setSelector(campo)}>
                            <Text style={s.secundario}>{campo === 'inicio' ? 'Desde' : 'Hasta'}</Text>
                            <Text style={s.fechaTexto}>{fechaCorta(rango[campo])}</Text>
                        </TouchableOpacity>
                    ))}
                </View>
                <TouchableOpacity style={s.flecha} accessibilityRole="button" accessibilityLabel="Periodo siguiente"
                    disabled={rango.fin >= hoy} onPress={() => moverPeriodo(1)}>
                    <Ionicons name="chevron-forward" size={20} color={rango.fin >= hoy ? '#94A3B8' : '#0F766E'} />
                </TouchableOpacity>
            </View>
            {selector && (
                <DateTimePicker
                    mode="date"
                    value={rango[selector]}
                    minimumDate={selector === 'fin' ? rango.inicio : undefined}
                    maximumDate={selector === 'inicio' ? rango.fin : hoy}
                    display={Platform.OS === 'ios' ? 'inline' : 'default'}
                    onChange={(evento, fecha) => {
                        const campo = selector;
                        setSelector(null);
                        if (evento.type === 'set' && fecha) cambiarRango({ ...rango, [campo]: diaLocal(fecha) });
                    }}
                />
            )}
            {estado === 'cargando' && <ActivityIndicator color="#1FA9A6" accessibilityLabel="Cargando periodo" />}
            {estado === 'error' && (
                <TouchableOpacity accessibilityRole="button" onPress={() => setReintento(valor => valor + 1)}>
                    <Text style={s.enlace}>No pudimos cargar el periodo. Reintentar</Text>
                </TouchableOpacity>
            )}
            {estado === 'listo' && (!items.length ? (
                <Text style={s.secundario}>No hay actividades completadas en estas fechas.</Text>
            ) : (
                <>
                    <Text style={s.titulo}>XP ganado · {items.reduce((suma, item) => suma + item.xpEarned, 0)} XP</Text>
                    {totales.map(fuente => (
                        <TouchableOpacity key={fuente.id} accessibilityRole="button"
                            accessibilityState={{ selected: seleccion === fuente.id }}
                            accessibilityLabel={`${fuente.label}, ${fuente.total} XP`}
                            style={[s.barraOpcion, seleccion === fuente.id && s.seleccion]}
                            onPress={() => {
                                setSeleccion(seleccion === fuente.id ? null : fuente.id);
                                setVisibles(5);
                            }}>
                            <View style={s.linea}>
                                <View style={s.leyenda}>
                                    <View style={[s.punto, { backgroundColor: fuente.color }]} />
                                    <Text style={s.secundario}>{fuente.label}</Text>
                                </View>
                                <Text style={s.fechaTexto}>{fuente.total} XP</Text>
                            </View>
                            <View style={s.pista}>
                                <View style={[s.barra, { width: `${fuente.total / maximo * 100}%`, backgroundColor: fuente.color }]} />
                            </View>
                        </TouchableOpacity>
                    ))}
                    <View style={s.linea}>
                        <Text style={s.titulo}>{seleccion ? FUENTES.find(fuente => fuente.id === seleccion)?.label : 'Actividades completadas'}</Text>
                        {seleccion && (
                            <TouchableOpacity accessibilityRole="button" onPress={() => { setSeleccion(null); setVisibles(5); }}>
                                <Text style={s.enlace}>Ver todas</Text>
                            </TouchableOpacity>
                        )}
                    </View>
                    {!detalle.length && <Text style={s.secundario}>Sin puntos de este tipo en el periodo.</Text>}
                    {detalle.slice(0, visibles).map(item => (
                        <View key={item.activityId} style={[s.linea, s.detalle]}>
                            <View style={s.nombre}>
                                <Text style={s.fechaTexto}>{item.title}</Text>
                                <Text style={s.secundario}>{fechaCorta(new Date(item.completedAt))}</Text>
                            </View>
                            <Text style={s.fechaTexto}>{seleccion ? puntos(item, seleccion) : item.xpEarned} XP</Text>
                        </View>
                    ))}
                    {detalle.length > visibles && (
                        <TouchableOpacity accessibilityRole="button" onPress={() => setVisibles(valor => valor + 5)}>
                            <Text style={s.enlace}>Ver más actividades</Text>
                        </TouchableOpacity>
                    )}
                </>
            ))}
        </View>
    );
}

const s = StyleSheet.create({
    card: { backgroundColor: '#fff', borderRadius: 14, padding: 14, gap: 12 },
    fila: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    flecha: { width: 32, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
    fechas: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    fecha: { flex: 1, minWidth: 90, minHeight: 44, justifyContent: 'center', backgroundColor: '#E8FFFF', borderRadius: 8, padding: 7 },
    fechaTexto: { fontSize: 12, fontWeight: '700', color: '#0D1B3E' },
    titulo: { fontSize: 14, fontWeight: '800', color: '#0D1B3E', flexShrink: 1 },
    secundario: { color: '#475569', fontSize: 12 },
    enlace: { color: '#0F766E', fontWeight: '700', paddingVertical: 6 },
    barraOpcion: { borderRadius: 8, padding: 7, gap: 6 },
    seleccion: { backgroundColor: '#E8FFFF' },
    linea: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
    leyenda: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    punto: { width: 8, height: 8, borderRadius: 4 },
    pista: { height: 7, borderRadius: 4, backgroundColor: '#E2E8F0', overflow: 'hidden' },
    barra: { height: '100%', borderRadius: 4 },
    detalle: { paddingTop: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#B2E8E6' },
    nombre: { flex: 1, gap: 3 },
});
