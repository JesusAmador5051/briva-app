import { useState } from 'react';
import { Alert } from 'react-native';
import { createActividad } from '../../api/actividades';
import { Actividad } from '../../types/actividades.types';

export function useActividadForm(actividadInicial?: Actividad) {

    const [pasoActual, setPasoActual] = useState(1);
    const [errors, setErrors] = useState<Record<string, boolean>>({});

    const [titulo, setTitulo] = useState(actividadInicial?.title ?? '');
    const [descripcion, setDescripcion] = useState(actividadInicial?.description ?? '');
    const [categoria, setCategoria] = useState<'academic' | 'health' | 'habit' | 'work' | 'productivity' | 'other'>('academic');
    const [fechaHora, setFechaHora] = useState<Date>(new Date());
    const [duracion, setDuracion] = useState('');
    const [timerType, setTimerType] = useState<'simple' | 'pomodoro' | 'none'>('none');

    const [pomodoroTrabajo, setPomodoroTrabajo] = useState('25');
    const [pomodoroDescanso, setPomodoroDescanso] = useState('5');
    const [pomodoroLargo, setPomodoroLargo] = useState('15');
    const [pomodoroCiclos, setPomodoroCiclos] = useState('4');

    const [prioridad, setPrioridad] = useState<'high' | 'medium' | 'low'>('medium');
    const [verificacion, setVerificacion] = useState<'none' | 'photo' | 'questions' | 'both'>('none');
    const [blockedApps, setBlockedApps] = useState(false); // ← estaba faltando

    const validarPaso = (paso: number): boolean => {
        const erroresNuevos: Record<string, boolean> = {};

        if (paso === 1) {
            if (!titulo.trim()) erroresNuevos.titulo = true;
        }

        if (paso === 2) {
            if (!duracion.trim()) erroresNuevos.duracion = true;
        }

        setErrors(erroresNuevos);
        return Object.keys(erroresNuevos).length === 0;
    };

    const handleSiguiente = () => {
        if (!validarPaso(pasoActual)) return;
        setPasoActual(pasoActual + 1);
    };

    const handleAtras = () => {
        setErrors({});
        setPasoActual(pasoActual - 1);
    };

    const handleGuardar = async (): Promise<boolean> => {
        if (!validarPaso(pasoActual)) return false;

        const payload = {
            title: titulo.trim(),
            description: descripcion.trim(),
            startDatetime: fechaHora.toISOString(),
            estimatedDuration: Number(duracion),
            priority: prioridad,
            category: categoria,
            verificationMethod: verificacion,
            timerType,
            blockedAppsEnabled: blockedApps,
            forceCreate: false,
            ...(timerType === 'pomodoro' && {
                pomodoroConfig: {
                    workMinutes: Number(pomodoroTrabajo),
                    shortBreakMinutes: Number(pomodoroDescanso),
                    longBreakMinutes: Number(pomodoroLargo),
                    cyclesBeforeLongBreak: Number(pomodoroCiclos),
                }
            })
        };

        try {
            await createActividad(payload);
            return true;
        } catch (err: any) {
            const msg = err?.response?.data?.message ?? 'Error al guardar';
            Alert.alert('Error', Array.isArray(msg) ? msg.join('\n') : msg);
            return false;
        }
    };

    return {
        pasoActual, errors,
        titulo, setTitulo,
        descripcion, setDescripcion,
        categoria, setCategoria,
        fechaHora, setFechaHora,
        duracion, setDuracion,
        timerType, setTimerType,
        pomodoroTrabajo, setPomodoroTrabajo,
        pomodoroDescanso, setPomodoroDescanso,
        pomodoroLargo, setPomodoroLargo,
        pomodoroCiclos, setPomodoroCiclos,
        prioridad, setPrioridad,
        verificacion, setVerificacion,
        blockedApps, setBlockedApps,
        handleSiguiente,
        handleAtras,
        handleGuardar,
    };
}