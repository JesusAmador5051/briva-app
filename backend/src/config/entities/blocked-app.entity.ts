import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

export type AppPriorityLevel = 'low' | 'medium' | 'high';

@Entity('blocked_apps')
export class BlockedApp {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  // Identificador de la app en el SO (ej: com.instagram.android)
  @Column({ name: 'app_package' })
  appPackage!: string;

  @Column({
    name: 'priority_level',
    type: 'enum',
    enum: ['low', 'medium', 'high'],
  })
  priorityLevel!: AppPriorityLevel;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
