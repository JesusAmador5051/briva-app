export interface CrearActividad {
    title: string;
    description: string;
    startDatetime: string;
    estimatedDuration: number;
    priority: 'high' | 'medium' | 'low';
    category: 'academic' | 'health' | 'habits' | 'work' | 'productivity' | 'other';
    verificationMethod: 'none' | 'photo' | 'questions' | 'both';
    timerType: 'simple' | 'pomodoro' | 'none';
    blockedAppsEnabled: boolean;
    pomodoroConfig?: PomodoroConfig;
    forceCreate?: boolean;

}

export interface PomodoroConfig {
    workMinutes: number;
    shortBreakMinutes: number;
    longBreakMinutes: number;
    cyclesBeforeLongBreak: number;

}

export interface Actividad {
    id: string;
    userId: string;
    title: string;
    description: string;
    startDatetime: string;
    estimatedDuration: number;
    priority: 'high' | 'medium' | 'low';
    category: 'academic' | 'health' | 'habits' | 'work' | 'productivity' | 'other';
    status: 'pending' | 'in_progress' | 'completed' | 'overdue' | 'overdue_postponed'
    overdueAt?: string | null;
    verificationMethod: 'none' | 'photo' | 'questions' | 'both';
    routineMode: 'normal' | 'flexible' | 'strict';
    photoUrl: string | null;
    timerType: 'simple' | 'pomodoro' | 'none'; // ← agregar
    xpEarned: number;
    blockedAppsEnabled: boolean;
    pomodoroConfig: PomodoroConfig | null;
    completedAt: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface ActividadResponse {
    message: string;
    data: Actividad;
}

// Para el GET /api/actividades
export interface GetActividadesParams {
    date?: string;       // 'YYYY-MM-DD' — filtra por día exacto
    from?: string;       // 'YYYY-MM-DD' — rango inicio
    to?: string;         // 'YYYY-MM-DD' — rango fin
    status?: Actividad['status'];
    priority?: Actividad['priority'];
}

export interface ListadoActividadesResponse {
    message: string;
    data: Actividad[];
}

// ── HU-08: Actividades atrasadas ─────────────────────────────────────────────
export interface GetAtrasadasParams {
    page?: number;
    limit?: number;
}

export interface AtrasadasResponse {
    data: Actividad[];
    total: number;
}

export interface SiguienteEspacioResponse {
    suggestedDatetime: string;
}

export interface ReprogramarBody {
    newDatetime: string; // ISO 8601 UTC
}
