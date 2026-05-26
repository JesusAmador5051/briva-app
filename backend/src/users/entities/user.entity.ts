import { Exclude } from 'class-transformer';
import { Column, CreateDateColumn, Entity, UpdateDateColumn } from 'typeorm';

export type RoutineMode = 'flexible' | 'normal' | 'strict';

@Entity('users')
export class User {
  @Column({
    type: 'uuid',
    primary: true,
    generated: false,
    default: () => 'gen_random_uuid()',
  })
  id!: string;

  @Column({ unique: true })
  email!: string;

  @Column()
  name!: string;

  @Exclude()
  @Column({ name: 'password_hash' })
  passwordHash!: string;

  @Exclude()
  @Column({ name: 'refresh_token_hash', nullable: true, type: 'text' })
  refreshTokenHash!: string | null;

  @Column({
    name: 'routine_mode',
    type: 'enum',
    enum: ['flexible', 'normal', 'strict'],
    default: 'normal',
  })
  routineMode!: RoutineMode;

  @Column({ default: 0 })
  xp!: number;

  @Column({ name: 'current_streak', default: 0 })
  currentStreak!: number;

  @Column({ name: 'last_streak_date', nullable: true, type: 'date' })
  lastStreakDate!: string | null;

  @Column({ name: 'rewards_enabled', default: true })
  rewardsEnabled!: boolean;

  // Para evaluar días calendario de racha sin depender del cliente
  @Column({
    name: 'timezone',
    default: 'America/Tijuana',
  })
  timezone!: string;

  @Column({ name: 'pomodoro_work_minutes', default: 25 })
  pomodoroWorkMinutes!: number;

  @Column({ name: 'pomodoro_short_break', default: 5 })
  pomodoroShortBreak!: number;

  @Column({ name: 'pomodoro_long_break', default: 15 })
  pomodoroLongBreak!: number;

  @Column({ name: 'pomodoro_cycles', default: 4 })
  pomodoroCycles!: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
