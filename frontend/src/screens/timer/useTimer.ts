import { useState, useEffect, useRef, useCallback } from 'react';


import { Alert } from 'react-native';
import { iniciarTimer, pausarTimer, reanudarTimer, finalizarTimer, getEstadoTimer, saltarFaseTimer } from '../../api/timer';
import { TimerSession } from '../../types/timer.types';
import { Actividad } from '../../types/actividades.types';

export function useTimer(actividad: Actividad) {
    const [sesion, setSesion] = useState<TimerSession | null>(null);
    const [segundos, setSegundos] = useState(0);
    const [loading, setLoading] = useState(false);
    const intervaloRef = useRef<ReturnType<typeof setInterval> | null>(null);

    useEffect(() => {
        const cargarEstado = async () => {
            try {
                const estado = await getEstadoTimer(actividad.id);
                setSesion(estado);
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

            }
        };

        cargarEstado();
        return () => detenerIntervalo();
    }, [actividad.id]);


    const arrancarIntervalo = useCallback(() => {
        if (intervaloRef.current) return;
        intervaloRef.current = setInterval(() => {
            setSegundos((prev) => prev + 1);
        }, 1000);//cada 1000ms
    }, []);

    const detenerIntervalo = useCallback(() => {
        if (intervaloRef.current) {
            clearInterval(intervaloRef.current);
            intervaloRef.current = null;
        }
    }, []);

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

    const pausar = useCallback(async () => {
        if (!sesion) return;
        setLoading(true);
        detenerIntervalo();
        try {
            const pausada = await pausarTimer(sesion.id,
                {
                    currentPhase: sesion.currentPhase ?? undefined,
                    currentCycle: sesion.currentCycle,
                    completedCycles: sesion.completedCycles,
                }
            );
            setSesion(pausada);
            setSegundos(pausada.accumulatedSeconds);
        } catch (err: any) {
            Alert.alert('Error', 'No se pudo pausar');
            arrancarIntervalo(); // si falla, vuelve a correr
        } finally {
            setLoading(false);
        }
    }, [sesion]);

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

    const saltarFase = useCallback(async () => {
        if (!sesion) return;
        setLoading(true);
        try {
            const nuevaSesion = await saltarFaseTimer(sesion.id);
            setSesion(nuevaSesion);
        } catch (err: any) {
            const msg = err?.response?.data?.message ?? 'No se pudo saltar de fase';
            Alert.alert('Error', msg);
        } finally {
            setLoading(false);
        }
    }, [sesion]);

    const formatearTiempo = (seg: number): string => {
        const h = Math.floor(seg / 3600);
        const m = Math.floor((seg % 3600) / 60);
        const s = seg % 60;
        if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
        return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    };

    const segundosFase = (): number => {
        if (!sesion?.pomodoroConfig || !sesion.currentPhase) return segundos;
        const config = sesion.pomodoroConfig;
        const minutosFase =
            sesion.currentPhase === 'work' ? config.workMinutes :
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
        pausado: sesion?.status === 'paused',
        finalizado: sesion?.status === 'finished',
        sinIniciar: !sesion,
        formatearTiempo,
        segundosFase,
        iniciar,
        pausar,
        reanudar,
        finalizar,
        saltarFase,
    };
}