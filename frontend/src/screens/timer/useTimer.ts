import { useState, useEffect, useRef, useCallback } from 'react';
import { Alert } from 'react-native';
import { iniciarTimer, pausarTimer, reanudarTimer, finalizarTimer, getEstadoTimer } from '../../api/timer';
import { TimerSession, PomodoroPhase } from '../../types/timer.types';
import { Actividad } from '../../types/actividades.types';

export function useTimer(actividad: Actividad) {
    const [sesion, setSesion] = useState<TimerSession | null>(null);
    const [segundos, setSegundos] = useState(0);       // contador local en pantalla
    const [loading, setLoading] = useState(false);
    const intervaloRef = useRef<ReturnType<typeof setInterval> | null>(null);

    // ── Carga sesión existente si ya hay una ──
    useEffect(() => {
        const cargarEstado = async () => {
            try {
                const estado = await getEstadoTimer(actividad.id);
                setSesion(estado);
                // Si estaba corriendo, arranca el contador desde los segundos acumulados
                if (estado.status === 'running') {
                    const segundosDesdeInicio = Math.floor(
                        (Date.now() - new Date(estado.startedAt).getTime()) / 1000
                    );
                    setSegundos(estado.accumulatedSeconds + segundosDesdeInicio);
                    arrancarIntervalo();
                } else {
                    setSegundos(estado.accumulatedSeconds);
                }
            } catch {
                // No hay sesión activa, es la primera vez
            }
        };
        cargarEstado();
        return () => detenerIntervalo();
    }, [actividad.id]);

    const arrancarIntervalo = useCallback(() => {
        if (intervaloRef.current) return; // ya está corriendo
        intervaloRef.current = setInterval(() => {
            setSegundos((prev) => prev + 1);
        }, 1000);
    }, []);

    const detenerIntervalo = useCallback(() => {
        if (intervaloRef.current) {
            clearInterval(intervaloRef.current);
            intervaloRef.current = null;
        }
    }, []);

    // ── Iniciar ──
    const iniciar = useCallback(async () => {
        setLoading(true);
        try {
            const nueva = await iniciarTimer(actividad.id);
            setSesion(nueva);
            setSegundos(0);
            arrancarIntervalo();
        } catch (err: any) {
            const msg = err?.response?.data?.message ?? 'Error al iniciar';
            Alert.alert('Error', msg);
        } finally {
            setLoading(false);
        }
    }, [actividad.id]);

    // ── Pausar ──
    const pausar = useCallback(async () => {
        if (!sesion) return;
        setLoading(true);
        detenerIntervalo();
        try {
            const pausada = await pausarTimer(sesion.id, {
                currentPhase: sesion.currentPhase ?? undefined,
                currentCycle: sesion.currentCycle,
                completedCycles: sesion.completedCycles,
            });
            setSesion(pausada);
            setSegundos(pausada.accumulatedSeconds);
        } catch (err: any) {
            Alert.alert('Error', 'No se pudo pausar');
            arrancarIntervalo(); // si falla, vuelve a correr
        } finally {
            setLoading(false);
        }
    }, [sesion]);

    // ── Reanudar ──
    const reanudar = useCallback(async () => {
        if (!sesion) return;
        setLoading(true);
        try {
            const reanudada = await reanudarTimer(sesion.id);
            setSesion(reanudada);
            arrancarIntervalo();
        } catch (err: any) {
            Alert.alert('Error', 'No se pudo reanudar');
        } finally {
            setLoading(false);
        }
    }, [sesion]);

    // ── Finalizar ──
    const finalizar = useCallback(async (): Promise<boolean> => {
        if (!sesion) return false;
        setLoading(true);
        detenerIntervalo();
        try {
            const finalizada = await finalizarTimer(sesion.id);
            setSesion(finalizada);
            return true;
        } catch (err: any) {
            Alert.alert('Error', 'No se pudo finalizar');
            return false;
        } finally {
            setLoading(false);
        }
    }, [sesion]);

    // ── Helpers de formato ──
    const formatearTiempo = (seg: number): string => {
        const h = Math.floor(seg / 3600);
        const m = Math.floor((seg % 3600) / 60);
        const s = seg % 60;
        if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
        return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    };

    // Para pomodoro: segundos restantes en la fase actual
    const segundosFase = (): number => {
        if (!sesion?.pomodoroConfig || !sesion.currentPhase) return segundos;
        const config = sesion.pomodoroConfig;
        const minutosFase =
            sesion.currentPhase === 'work'        ? config.workMinutes :
            sesion.currentPhase === 'short_break' ? config.shortBreakMinutes :
            config.longBreakMinutes;
        const totalFase = minutosFase * 60;
        const transcurridos = sesion.phaseStartedAt
            ? Math.floor((Date.now() - new Date(sesion.phaseStartedAt).getTime()) / 1000)
            : 0;
        return Math.max(0, totalFase - transcurridos);
    };

    return {
        sesion,
        segundos,
        loading,
        corriendo: sesion?.status === 'running',
        pausado:   sesion?.status === 'paused',
        finalizado: sesion?.status === 'finished',
        sinIniciar: !sesion,
        formatearTiempo,
        segundosFase,
        iniciar,
        pausar,
        reanudar,
        finalizar,
    };
}