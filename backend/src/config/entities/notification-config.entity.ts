import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  OneToOne,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

@Entity('notification_configs')
export class NotificationConfig {
  @Column({
    type: 'uuid',
    primary: true,
    generated: false,
    default: () => 'gen_random_uuid()',
  })
  id!: string;

  @Column({ name: 'user_id' })
  userId!: string;

  @OneToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ name: 'global_enabled', default: true })
  globalEnabled!: boolean;

  @Column({ name: 'notify_upcoming', default: true })
  notifyUpcoming!: boolean;

  @Column({ name: 'notify_overdue', default: true })
  notifyOverdue!: boolean;

  @Column({ name: 'anticipation_minutes', default: 15 })
  anticipationMinutes!: number;

  // "HH:mm" en zona del usuario, null = sin horario de silencio
  @Column({ name: 'silence_start', type: 'varchar', nullable: true })
  silenceStart!: string | null;

  @Column({ name: 'silence_end', type: 'varchar', nullable: true })
  silenceEnd!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
