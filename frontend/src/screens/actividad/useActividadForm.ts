import { useState } from 'react';
import { Alert } from 'react-native';
import { createActividad, updateActividad } from '../../api/actividades';
import { Actividad } from '../../types/actividades.types';
import { useConfigStore } from '../../store/configStore';
import { formatearFechaLocal } from './utils/fecha';


export function useActividadForm(actividadInicial?: Actividad) {

    const config = useConfigStore((state) => state.config);

    // Derivado del modo de rutina — solo strict cambia comportamiento
    const isStrict = config?.routineMode === 'strict';

    const [pasoActual, setPasoActual] = useState(1);
    const [errors, setErrors] = useState<Record<string, boolean>>({});

    const [titulo, setTitulo] = useState(actividadInicial?.title ?? '');
    const [descripcion, setDescripcion] = useState(actividadInicial?.description ?? '');

    const [categoria, setCategoria] = useState(actividadInicial?.category ?? 'academic');
    const [fechaHora, setFechaHora] = useState<Date>(
        actividadInicial ? new Date(actividadInicial.startDatetime) : new Date()
    );
    const [duracion, setDuracion] = useState(
        actividadInicial ? String(actividadInicial.estimatedDuration) : ''
    );
    const [timerType, setTimerType] = useState(actividadInicial?.timerType ?? 'none');
    const [prioridad, setPrioridad] = useState(actividadInicial?.priority ?? 'medium');

    // En modo strict siempre arranca en 'both', sin importar el valor guardado
    const [verificacion, setVerificacion] = useState(
        isStrict ? 'both' : (actividadInicial?.verificationMethod ?? 'none')
    );

    const [blockedApps, setBlockedApps] = useState(actividadInicial?.blockedAppsEnabled ?? false);

    const [pomodoroTrabajo, setPomodoroTrabajo] = useState(String(actividadInicial?.pomodoroConfig?.workMinutes ?? config?.pomodoroDefaults?.workMinutes));
    const [pomodoroDescanso, setPomodoroDescanso] = useState(String(actividadInicial?.pomodoroConfig?.shortBreakMinutes ?? config?.pomodoroDefaults?.shortBreakMinutes));
    const [pomodoroLargo, setPomodoroLargo] = useState(String(actividadInicial?.pomodoroConfig?.longBreakMinutes ?? config?.pomodoroDefaults?.longBreakMinutes));
    const [pomodoroCiclos, setPomodoroCiclos] = useState(String(actividadInicial?.pomodoroConfig?.cyclesBeforeLongBreak ?? config?.pomodoroDefaults?.cycles));

    const validarPaso = (paso: number): boolean => {
        const erroresNuevos: Record<string, boolean> = {};

        if (paso === 1) {
            if (!titulo.trim()) {
                erroresNuevos.titulo = true;
            } else if (titulo.trim().length < 3) {
                erroresNuevos.tituloCorto = true;
            } else if (titulo.trim().length > 60) {
                erroresNuevos.tituloLargo = true;
            }

            if (descripcion.trim().length > 200) {
                erroresNuevos.descripcionLarga = true;
            }

            if (!categoria) erroresNuevos.categoria = true;
        }

        if (paso === 2) {
            const minutos = Number(duracion);
            if (!Number.isInteger(minutos) || minutos < 1 || minutos > 1440) {
                erroresNuevos.duracion = true;
            }
        }

        setErrors(erroresNuevos);
        return Object.keys(erroresNuevos).length === 0;
    };

    const handleSiguiente = () => {
        if (pasoActual >= 3 || !validarPaso(pasoActual)) return;
        setPasoActual(pasoActual + 1);
    };

    const handleAtras = () => {
        setErrors({});
        setPasoActual(Math.max(1, pasoActual - 1));
    };

    const handleGuardar = async (): Promise<Actividad | false> => {
        for (const paso of [1, 2, 3]) {
            if (!validarPaso(paso)) {
                setPasoActual(paso);
                return false;
            }
        }

        const payload = {
            title: titulo.trim(),
            description: descripcion.trim(),
            startDatetime: formatearFechaLocal(fechaHora),
            estimatedDuration: Number(duracion),
            priority: prioridad,
            category: categoria,
            // En strict siempre mandamos 'both' — el back lo fuerza igual, pero
            // así el payload es consistente con lo que el usuario ve en pantalla
            verificationMethod: isStrict ? 'both' : verificacion,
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
            if (actividadInicial) {
                await updateActividad(actividadInicial.id, payload);
                return { ...actividadInicial, ...payload } as Actividad;
            } else {
                const creada = await createActividad(payload);
                return creada;
            }
        } catch (err: any) {
            if (err?.response?.status === 409) {
                const conflicto = err.response.data.conflict;
                const horaConflicto = new Date(conflicto.startDatetime).toLocaleTimeString('es-MX', {
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: true,
                });

                return new Promise((resolve) => {
                    Alert.alert(
                        'Conflicto de horario',
                        `Ya tienes "${conflicto.title}" a las ${horaConflicto}. ¿Quieres crear la actividad de todas formas?`,
                        [
                            {
                                text: 'Cancelar',
                                style: 'cancel',
                                onPress: () => resolve(false),
                            },
                            {
                                text: 'Crear de todas formas',
                                style: 'destructive',
                                onPress: async () => {
                                    try {
                                        const creada = await createActividad({ ...payload, forceCreate: true });
                                        resolve(creada);
                                    } catch (err2: any) {
                                        const msg = err2?.response?.data?.message ?? 'Error al guardar';
                                        Alert.alert('Error', msg);
                                        resolve(false);
                                    }
                                },
                            },
                        ]
                    );
                });
            }

            const msg = err?.response?.data?.message ?? 'Error al guardar';
            Alert.alert('Error', Array.isArray(msg) ? msg.join('\n') : msg);
            return false;
        }
    };

    return {
        pasoActual, errors,
        isStrict,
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
