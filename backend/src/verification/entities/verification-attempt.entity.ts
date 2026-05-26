import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import {
  Activity,
  VerificationMethod,
} from '../../activities/entities/activity.entity';
import { User } from '../../users/entities/user.entity';

export interface XpBreakdown {
  verification: number;
  questions: number;
  pomodoro: number;
  total: number;
}

@Entity('verification_attempts')
export class VerificationAttempt {
  @Column({
    type: 'uuid',
    primary: true,
    generated: false,
    default: () => 'gen_random_uuid()',
  })
  id!: string;

  @Column({ name: 'activity_id' })
  activityId!: string;

  @ManyToOne(() => Activity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'activity_id' })
  activity!: Activity;

  @Column({ name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({
    name: 'verification_method',
    type: 'enum',
    enum: VerificationMethod,
  })
  verificationMethod!: VerificationMethod;

  // URL en Supabase Storage
  @Column({ name: 'photo_url', type: 'text', nullable: true })
  photoUrl!: string | null;

  @Column({ name: 'photo_approved', type: 'boolean', nullable: true })
  photoApproved!: boolean | null;

  // Preguntas generadas por Gemini
  @Column({ name: 'questions_generated', type: 'jsonb', nullable: true })
  questionsGenerated!: string[] | null;

  // Respuestas del usuario
  @Column({ name: 'questions_answered', type: 'jsonb', nullable: true })
  questionsAnswered!: string[] | null;

  @Column({ name: 'correct_answers', type: 'int', nullable: true })
  correctAnswers!: number | null;

  @Column({ name: 'total_questions', type: 'int', nullable: true })
  totalQuestions!: number | null;

  // true si el intento completo fue aprobado (foto + preguntas segun corresponda)
  @Column({ default: false })
  approved!: boolean;

  @Column({ name: 'attempt_count', default: 0 })
  attemptCount!: number;

  @Column({ name: 'manual_unlock', default: false })
  manualUnlock!: boolean;

  // Desglose de XP otorgado en este intento
  @Column({ name: 'xp_breakdown', type: 'jsonb', nullable: true })
  xpBreakdown!: XpBreakdown | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
