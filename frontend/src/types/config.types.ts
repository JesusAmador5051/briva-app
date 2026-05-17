export type RoutineMode = 'flexible' | 'normal' | 'strict';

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

export interface UpdateBlockedAppsDto {
    apps: BlockedApp[];
}