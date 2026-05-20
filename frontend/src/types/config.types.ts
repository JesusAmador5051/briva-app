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
  packageName: string;
  label?: string;
}

export interface NotificationConfig {
  globalEnabled: boolean;
  notifyUpcoming: boolean;
  notifyOverdue: boolean;
  anticipationMinutes: number;
  silenceStart: string | null;
  silenceEnd: string | null;
}

export interface UserConfig {
  routineMode: RoutineMode;
  rewardsEnabled: boolean;
  pomodoroDefaults: PomodoroDefaults;
  apps: BlockedApp[];
  notifications: NotificationConfig;
}

export interface UpdateConfigDto {
  routineMode?: RoutineMode;
  rewardsEnabled?: boolean;
  pomodoroDefaults?: PomodoroDefaults;
  notifications?: Partial<NotificationConfig>;
}

export interface UpdateRoutineModeDto {
  routineMode: RoutineMode;
}