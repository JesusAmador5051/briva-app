import { useState } from 'react';
import { Alert } from 'react-native';
import { updateActividad } from '../../api/actividades';
import { Actividad } from '../../types/actividades.types';

export function useEditarActividad(actividad: Actividad) {

    const [pasoActual, setPasoActual] = useState(1);
    const [errors, setErrors] = useState<Record<string, boolean>>({});

    // ── Precarga con los datos existentes ──
    const [titulo, setTitulo] = useState(actividad.title);
    const [descripcion, setDescripcion] = useState(actividad.description ?? '');
    const [categoria, setCategoria] = useState(actividad.category);
    const [fechaHora, setFechaHora] = useState(new Date(actividad.startDatetime));
    const [duracion, setDuracion] = useState(String(actividad.estimatedDuration));
    const [timerType, setTimerType] = useState(actividad.pomodoroConfig ? 'pomodoro' : 'none' as 'simple' | 'pomodoro' | 'none');

    const [pomodoroTrabajo, setPomodoroTrabajo] = useState(
        String(actividad.pomodoroConfig?.workMinutes ?? 25)
    );
    const [pomodoroDescanso, setPomodoroDescanso] = useState(
        String(actividad.pomodoroConfig?.shortBreakMinutes ?? 5)
    );
    const [pomodoroLargo, setPomodoroLargo] = useState(
        String(actividad.pomodoroConfig?.longBreakMinutes ?? 15)
    );
    const [pomodoroCiclos, setPomodoroCiclos] = useState(
        String(actividad.pomodoroConfig?.cyclesBeforeLongBreak ?? 4)
    );

    const [prioridad, setPrioridad] = useState(actividad.priority);
    const [verificacion, setVerificacion] = useState(actividad.verificationMethod);
    const [blockedApps, setBlockedApps] = useState(actividad.blockedAppsEnabled);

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

    const handleGuardar = async (): Promise<Actividad | null> => {
        if (!validarPaso(pasoActual)) return null;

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
            }),
        };

        try {
            const actualizada = await updateActividad(actividad.id, payload);
            return actualizada;
        } catch (err: any) {
            const msg = err?.response?.data?.message ?? 'Error al guardar';
            Alert.alert('Error', Array.isArray(msg) ? msg.join('\n') : msg);
            return null;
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