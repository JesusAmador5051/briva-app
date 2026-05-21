import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Activity } from '../activities/entities/activity.entity';
import { GeminiService } from '../common/services/gemini.service';
import { SupabaseStorageService } from '../common/services/supabase-storage.service';
import { VerificationAttempt } from './entities/verification-attempt.entity';
import { VerificationController } from './verification.controller';
import { VerificationService } from './verification.service';
import { GamificationModule } from '../gamification/gamification.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([VerificationAttempt, Activity]),
    GamificationModule,
  ],
  controllers: [VerificationController],
  providers: [VerificationService, GeminiService, SupabaseStorageService],
})
export class VerificationModule {}
