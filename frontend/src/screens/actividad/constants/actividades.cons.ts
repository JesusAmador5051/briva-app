import { Actividad } from "../../../types/actividades.types";


//home y  actividad modal
export const CATEGORIA_LABEL: Record<Actividad['category'], string> = {
    academic: 'Académica',
    health: 'Salud',
    habits: 'Hábito',
    work: 'Trabajo',
    productivity: 'Productividad',
    other: 'Otro',
};

// ── ESTADO: verde = completada, amarillo = pendiente, rojo = no realizada ────
export const STATUS_CONFIG: Record<
    Actividad['status'],
    { label: string; color: string; bg: string; icon: string }
> = {
    completed:         { label: 'Completada', color: '#166534', bg: '#DCFCE7', icon: 'checkmark-circle' },
    pending:           { label: 'Pendiente',  color: '#92400E', bg: '#FEF3C7', icon: 'time-outline' },
    overdue:           { label: 'Atrasada',   color: '#B91C1C', bg: '#FEE2E2', icon: 'alert-circle' },
    in_progress:       { label: 'En curso',   color: '#4338CA', bg: '#EEF0FF', icon: 'play-circle-outline' },
    overdue_postponed: { label: 'Pospuesta',  color: '#475569', bg: '#E2E8F0', icon: 'pause-circle-outline' },
};

// Respaldo para cualquier estado que el backend mande y no esté en STATUS_CONFIG
// (por ejemplo una actividad "no completada"). Evita el crash "Cannot read property 'bg' of undefined".
const STATUS_RESPALDO = { label: 'No completada', color: '#B91C1C', bg: '#FEE2E2', icon: 'close-circle' };

export const getStatusConfig = (
    status: string
): { label: string; color: string; bg: string; icon: string } =>
    (STATUS_CONFIG as Record<string, { label: string; color: string; bg: string; icon: string }>)[status] ??
    STATUS_RESPALDO;

// ── PRIORIDAD: cápsula con escala de teal y banderitas (3 / 2 / 1) ───────────
export const PRIORITY_PILL: Record<
    Actividad['priority'],
    { label: string; bg: string; fg: string; flags: number }
> = {
    high:   { label: 'Alta',  bg: '#0F766E', fg: '#FFFFFF', flags: 3 },
    medium: { label: 'Media', bg: '#1FA9A6', fg: '#FFFFFF', flags: 2 },
    low:    { label: 'Baja',  bg: '#7DD3CF', fg: '#FFFFFF', flags: 1 },
};

// Etiqueta + color de texto de la prioridad (modal de detalle, etc.)
export const PRIORITY_CONFIG: Record<
    Actividad['priority'],
    { label: string; color: string }
> = {
    high:   { label: 'Alta',  color: '#0F766E' },
    medium: { label: 'Media', color: '#1FA9A6' },
    low:    { label: 'Baja',  color: '#4BB5B0' },
};

export const VERIFICACION_LABEL: Record<Actividad['verificationMethod'], string> = {
    none:      'Ninguna',
    photo:     'Foto',
    questions: 'Preguntas',
    both:      'Foto + Preguntas',
};

// Crear y Editar (las etiquetas salen de CATEGORIA_LABEL para que no se desfasen)
export const CATEGORIAS = [
    { value: 'academic',     label: CATEGORIA_LABEL.academic,     icon: 'book-outline' },
    { value: 'health',       label: CATEGORIA_LABEL.health,       icon: 'fitness-outline' },
    { value: 'habits',       label: CATEGORIA_LABEL.habits,       icon: 'repeat-outline' },
    { value: 'work',         label: CATEGORIA_LABEL.work,         icon: 'briefcase-outline' },
    { value: 'productivity', label: CATEGORIA_LABEL.productivity, icon: 'flash-outline' },
    { value: 'other',        label: CATEGORIA_LABEL.other,        icon: 'grid-outline' },
] as const;

// PRIORIDAD: misma escala teal que PRIORITY_PILL (rojo/verde/amarillo quedan para el estado)
export const PRIORIDADES = [
    { value: 'high',   label: 'Alta',  color: '#0F766E' },
    { value: 'medium', label: 'Media', color: '#1FA9A6' },
    { value: 'low',    label: 'Baja',  color: '#4BB5B0' },
] as const;

export const TIMER_TYPES = [
    { value: 'none',     label: 'Sin timer', icon: 'ban-outline' },
    { value: 'simple',   label: 'Simple',    icon: 'stopwatch-outline' },
    { value: 'pomodoro', label: 'Pomodoro',  icon: 'timer-outline' },
] as const;

export const VERIFICACIONES = [
    { value: 'none',      label: VERIFICACION_LABEL.none      },
    { value: 'photo',     label: VERIFICACION_LABEL.photo     },
    { value: 'questions', label: VERIFICACION_LABEL.questions },
    { value: 'both',      label: VERIFICACION_LABEL.both      },
] as const;