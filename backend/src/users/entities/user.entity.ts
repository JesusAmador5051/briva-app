import { Exclude } from 'class-transformer';
import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export type RoutineMode = 'flexible' | 'normal' | 'strict';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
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

  @Column({ name: 'rewards_enabled', default: true })
  rewardsEnabled!: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
