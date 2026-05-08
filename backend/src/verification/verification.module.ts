import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Activity } from '../activities/entities/activity.entity';
import { GeminiService } from '../common/services/gemini.service';
import { SupabaseStorageService } from '../common/services/supabase-storage.service';
import { VerificationAttempt } from './entities/verification-attempt.entity';
import { VerificationController } from './verification.controller';
import { VerificationService } from './verification.service';

@Module({
  imports: [TypeOrmModule.forFeature([VerificationAttempt, Activity])],
  controllers: [VerificationController],
  providers: [VerificationService, GeminiService, SupabaseStorageService],
})
export class VerificationModule {}
