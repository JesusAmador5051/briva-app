export type TimerStatus = 'running' | 'paused' | 'finished';
export type PomodoroPhase = 'work' | 'short_break' | 'long_break';

export interface PomodoroSessionConfig {
    workMinutes: number;
    shortBreakMinutes: number;
    longBreakMinutes: number;
    cyclesBeforeLongBreak: number;
}

export interface TimerSession {
    id: string;
    activityId: string;
    userId: string;
    timerType: 'simple' | 'pomodoro';
    status: TimerStatus;
    startedAt: string;
    pausedAt: string | null;
    accumulatedSeconds: number;
    pomodoroConfig: PomodoroSessionConfig | null;
    currentCycle: number;
    completedCycles: number;
    currentPhase: PomodoroPhase | null;
    phaseStartedAt: string | null;
    finishedAt: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface PauseTimerDto {
    currentPhase?: PomodoroPhase;
    currentCycle?: number;
    completedCycles?: number;
}