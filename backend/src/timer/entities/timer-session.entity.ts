import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  UpdateDateColumn,
} from 'typeorm';
import {
  Activity,
  PomodoroConfig,
  TimerType,
} from '../../activities/entities/activity.entity';
import { User } from '../../users/entities/user.entity';

export enum TimerStatus {
  RUNNING = 'running',
  PAUSED = 'paused',
  FINISHED = 'finished',
}

export enum PomodoroPhase {
  WORK = 'work',
  SHORT_BREAK = 'short_break',
  LONG_BREAK = 'long_break',
}

@Entity('timer_sessions')
export class TimerSession {
  @Column({
    type: 'uuid',
    primary: true,
    generated: false,
    default: () => 'gen_random_uuid()',
  })
  id!: string;

  @Column({ name: 'activity_id' })
  activityId!: string;

  @Column({ name: 'user_id' })
  userId!: string;

  @Column({ type: 'enum', enum: TimerType, name: 'timer_type' })
  timerType!: TimerType;

  @Column({
    type: 'enum',
    enum: TimerStatus,
    default: TimerStatus.RUNNING,
  })
  status!: TimerStatus;

  @Column({ name: 'started_at', type: 'timestamptz' })
  startedAt!: Date;

  @Column({ name: 'paused_at', type: 'timestamptz', nullable: true })
  pausedAt!: Date | null;

  @Column({ name: 'accumulated_seconds', type: 'int', default: 0 })
  accumulatedSeconds!: number;

  @Column({ name: 'pomodoro_config', type: 'jsonb', nullable: true })
  pomodoroConfig!: PomodoroConfig | null;

  @Column({ name: 'current_cycle', type: 'int', default: 1 })
  currentCycle!: number;

  @Column({ name: 'completed_cycles', type: 'int', default: 0 })
  completedCycles!: number;

  @Column({
    type: 'enum',
    enum: PomodoroPhase,
    nullable: true,
    name: 'current_phase',
  })
  currentPhase!: PomodoroPhase | null;

  @Column({ name: 'phase_started_at', type: 'timestamptz', nullable: true })
  phaseStartedAt!: Date | null;

  @Column({ name: 'finished_at', type: 'timestamptz', nullable: true })
  finishedAt!: Date | null;

  @ManyToOne(() => Activity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'activity_id' })
  activity!: Activity;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
