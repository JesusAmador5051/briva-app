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

// ── ESTADO: cápsulas suaves (fondo pastel + texto apagado) ───────────────────
export const STATUS_CONFIG: Record<Actividad['status'], { label: string; color: string; bg: string }> = {
    completed:         { label: 'Completada', color: '#3F7D5B', bg: '#E8F5EE' },
    in_progress:       { label: 'En curso',   color: '#5557C7', bg: '#EEF0FF' }, // indigo suave
    overdue:           { label: 'Atrasada',   color: '#B4565A', bg: '#FCEDED' },
    pending:           { label: 'Pendiente',  color: '#64748B', bg: '#F1F5F9' },
    overdue_postponed: { label: 'Pospuesta',  color: '#A8742B', bg: '#FBF3E4' },
};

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
    photo:     'Fotografía',
    questions: 'Preguntas',
    both:      'Foto + Preguntas',
};

// Crear y Editar
export const CATEGORIAS = [
    { value: 'academic', label: 'Académico', icon: 'book-outline' },
{ value: 'health',   label: 'Salud',     icon: 'fitness-outline' },
{ value: 'habits',    label: 'Hábito',    icon: 'repeat-outline' },
{ value: 'work',     label: 'Trabajo',   icon: 'briefcase-outline' },
{ value: 'productivity', label: 'Productividad', icon: 'flash-outline' },
{ value: 'other',    label: 'Otro',      icon: 'grid-outline' }
] as const;

export const PRIORIDADES = [
    { value: 'high',   label: 'Alta',  color: '#EF4444' },
    { value: 'medium', label: 'Media', color: '#F59E0B' },
    { value: 'low',    label: 'Baja',  color: '#22C55E' },
] as const;

export const TIMER_TYPES = [
    { value: 'none',     label: 'Sin timer', icon: '🚫' },
    { value: 'simple',   label: 'Simple',    icon: '⏱️' },
    { value: 'pomodoro', label: 'Pomodoro',  icon: '🍅' },
] as const;

export const VERIFICACIONES = [
    { value: 'none',      label: 'Ninguna'   },
    { value: 'photo',     label: 'Foto'      },
    { value: 'questions', label: 'Preguntas' },
    { value: 'both',      label: 'Ambos'     },
] as const;