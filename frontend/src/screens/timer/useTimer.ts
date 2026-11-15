import { useState, useEffect, useCallback } from 'react';


import { Alert, AppState } from 'react-native';
import { iniciarTimer, pausarTimer, reanudarTimer, finalizarTimer, getEstadoTimer, saltarFaseTimer } from '../../api/timer';
import { TimerSession } from '../../types/timer.types';
import { Actividad } from '../../types/actividades.types';

export function useTimer(actividad: Actividad) {
    const [sesion, setSesion] = useState<TimerSession | null>(null);
    const [ahora, setAhora] = useState(Date.now);
    const [loading, setLoading] = useState(false);
    const [consultando, setConsultando] = useState(true);
    const [errorEstado, setErrorEstado] = useState(false);

    const cargarEstado = useCallback(async () => {
        setConsultando(true);
        setErrorEstado(false);
        try {
            setSesion(await getEstadoTimer(actividad.id));
        } catch (error: any) {
            if (error?.response?.status === 404) {
                setSesion(null);
            } else {
                setErrorEstado(true);
            }
        } finally {
            setAhora(Date.now());
            setConsultando(false);
        }
    }, [actividad.id]);

    useEffect(() => {
        void cargarEstado();
    }, [cargarEstado]);

    useEffect(() => {
        if (sesion?.status !== 'running') return;
        const actualizar = () => setAhora(Date.now());
        actualizar();
        const intervalo = setInterval(actualizar, 1000);
        const suscripcion = AppState.addEventListener('change', estado => {
            if (estado === 'active') actualizar();
        });
        return () => {
            clearInterval(intervalo);
            suscripcion.remove();
        };
    }, [sesion]);

    const segundos = (sesion?.accumulatedSeconds ?? 0) + (sesion?.status === 'running'
        ? Math.max(0, Math.floor((ahora - new Date(sesion.startedAt).getTime()) / 1000))
        : 0);

    const iniciar = useCallback(async () => {
        setLoading(true);
        try {
            const nueva = await iniciarTimer(actividad.id);
            setSesion(nueva);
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
        try {
            const pausada = await pausarTimer(sesion.id,
                {
                    currentPhase: sesion.currentPhase ?? undefined,
                    currentCycle: sesion.currentCycle,
                    completedCycles: sesion.completedCycles,
                }
            );
            setSesion(pausada);
        } catch (err: any) {
            Alert.alert('Error', 'No se pudo pausar');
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
        } catch (err: any) {
            Alert.alert('Error', 'No se pudo reanudar');
        } finally {
            setLoading(false);
        }
    }, [sesion]);

    const finalizar = useCallback(async (): Promise<boolean> => {
        if (!sesion) return false;
        setLoading(true);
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
        const fin = sesion.status === 'paused' && sesion.pausedAt ? new Date(sesion.pausedAt).getTime() : ahora;
        const transcurridos = sesion.phaseStartedAt
            ? Math.max(0, Math.floor((fin - new Date(sesion.phaseStartedAt).getTime()) / 1000))
            : 0;
        return Math.max(0, totalFase - transcurridos);
    };

    return {
        sesion,
        segundos,
        loading,
        consultando,
        errorEstado,
        cargarEstado,
        corriendo: sesion?.status === 'running',
        pausado: sesion?.status === 'paused',
        finalizado: sesion?.status === 'finished',
        sinIniciar: !sesion && !consultando && !errorEstado,
        formatearTiempo,
        segundosFase,
        iniciar,
        pausar,
        reanudar,
        finalizar,
        saltarFase,
    };
}
