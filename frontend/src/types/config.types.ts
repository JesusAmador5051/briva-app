export type RoutineMode = 'flexible' | 'normal' | 'strict';
export type AppPriorityLevel = 'low' | 'medium' | 'high';

export interface BlockedApp {
    id: string;
    userId: string;
    appPackage: string;
    priorityLevel: AppPriorityLevel;
    createdAt: string;
}

export interface BlockedAppItemDto {
    appPackage: string;
    priorityLevel: AppPriorityLevel;
}

export interface UpdateBlockedAppsDto {
    apps: BlockedAppItemDto[];
}

export interface PomodoroDefaults {
    workMinutes: number;
    shortBreakMinutes: number;
    longBreakMinutes: number;
    cycles: number;
}

export interface BlockedApp {
    packageName: string;  // ajusta según lo que devuelva tu backend
    label?: string;
}

export interface UserConfig {
    routineMode: RoutineMode;
    rewardsEnabled: boolean;
    pomodoroDefaults: PomodoroDefaults;
    apps: BlockedApp[];
}

export interface UpdateConfigDto {
    routineMode?: RoutineMode;
    rewardsEnabled?: boolean;
    pomodoroDefaults?: PomodoroDefaults;
}

export interface UpdateRoutineModeDto {
    routineMode: RoutineMode;
}

