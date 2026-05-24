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

export const STATUS_CONFIG: Record<Actividad['status'], { label: string; color: string; bg: string }> = {
    completed:         { label: 'Completada', color: '#16A34A', bg: '#DCFCE7' },
    in_progress:       { label: 'En curso',   color: '#fff',    bg: '#1FA9A6' },
    overdue:           { label: 'Atrasada',   color: '#DC2626', bg: '#FEE2E2' },
    pending:           { label: 'Pendiente',  color: '#555',    bg: '#F3F4F6' },
    overdue_postponed: { label: 'Pospuesta',  color: '#6B7280', bg: '#F3F4F6' },
};

export const PRIORITY_CONFIG: Record<
    Actividad['priority'],
    { label: string; color: string }
> = {
    high:   { label: 'Alta',  color: '#EF4444' },
    medium: { label: 'Media', color: '#F59E0B' },
    low:    { label: 'Baja',  color: '#22C55E' },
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