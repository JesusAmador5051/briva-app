import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

export enum Priority {
  HIGH = 'high',
  MEDIUM = 'medium',
  LOW = 'low',
}

export enum Category {
  ACADEMIC = 'academic',
  HEALTH = 'health',
  HABITS = 'habits',
  WORK = 'work',
  PRODUCTIVITY = 'productivity',
  OTHER = 'other',
}

export enum ActivityStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  OVERDUE = 'overdue',
  NOT_COMPLETED = 'not_completed',
  OVERDUE_POSTPONED = 'overdue_postponed',
}

export enum VerificationMethod {
  NONE = 'none',
  PHOTO = 'photo',
  QUESTIONS = 'questions',
  BOTH = 'both',
}

export enum TimerType {
  SIMPLE = 'simple',
  POMODORO = 'pomodoro',
  NONE = 'none',
}

export enum RoutineMode {
  FLEXIBLE = 'flexible',
  NORMAL = 'normal',
  STRICT = 'strict',
}

export interface PomodoroConfig {
  workMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  cyclesBeforeLongBreak: number;
}

@Entity('activities')
export class Activity {
  @Column({
    type: 'uuid',
    primary: true,
    generated: false,
    default: () => 'gen_random_uuid()',
  })
  id!: string;

  @Column({ name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ length: 255 })
  title!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ name: 'start_datetime', type: 'timestamptz' })
  startDatetime!: Date;

  // Duración en minutos, para calcular endTime y detectar conflictos
  @Column({ name: 'estimated_duration' })
  estimatedDuration!: number;

  @Column({ type: 'enum', enum: Priority, default: Priority.MEDIUM })
  priority!: Priority;

  @Column({ type: 'enum', enum: Category })
  category!: Category;

  @Column({
    type: 'enum',
    enum: ActivityStatus,
    default: ActivityStatus.PENDING,
  })
  status!: ActivityStatus;

  @Column({
    type: 'enum',
    enum: VerificationMethod,
    default: VerificationMethod.NONE,
    name: 'verification_method',
  })
  verificationMethod!: VerificationMethod;

  @Column({ type: 'enum', enum: RoutineMode, name: 'routine_mode' })
  routineMode!: RoutineMode;

  @Column({ name: 'photo_url', type: 'text', nullable: true })
  photoUrl!: string | null;

  @Column({
    name: 'timer_type',
    type: 'enum',
    enum: TimerType,
    default: TimerType.NONE,
  })
  timerType!: TimerType;

  @Column({ name: 'time_worked', default: 0 })
  timeWorked!: number;

  @Column({ name: 'xp_earned', default: 0 })
  xpEarned!: number;

  // Si true, activa el bloqueo de apps al iniciar esta actividad
  @Column({ name: 'blocked_apps_enabled', default: false })
  blockedAppsEnabled!: boolean;

  // Config por actividad, si es null, el temporizador usa la default del usuario
  @Column({ name: 'pomodoro_config', type: 'jsonb', nullable: true })
  pomodoroConfig!: PomodoroConfig | null;

  @Column({ name: 'notified_at', type: 'timestamptz', nullable: true })
  notifiedAt!: Date | null;

  @Column({ name: 'overdue_notified_at', type: 'timestamptz', nullable: true })
  overdueNotifiedAt!: Date | null;

  // Timestamp en que la actividad paso a estado overdue por el cron
  @Column({ name: 'overdue_at', type: 'timestamptz', nullable: true })
  overdueAt!: Date | null;

  @Column({ name: 'reminder_24h_sent', default: false })
  reminder24hSent!: boolean;

  @Column({ name: 'completed_at', type: 'timestamptz', nullable: true })
  completedAt!: Date | null;

  @Column({ name: 'gc_event_id', type: 'varchar', nullable: true })
  gcEventId!: string | null;

  @Column({ name: 'gc_sync_error', type: 'text', nullable: true })
  gcSyncError!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
