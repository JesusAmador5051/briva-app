import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  Activity,
  ActivityStatus,
  RoutineMode,
  TimerType,
  VerificationMethod,
} from '../activities/entities/activity.entity';
import { User } from '../users/entities/user.entity';
import { AzureOpenAIService } from '../common/services/azure-openai.service';
import { SupabaseStorageService } from '../common/services/supabase-storage.service';
import { EvaluateQuestionsDto } from './dto/evaluate-questions.dto';
import { GenerateQuestionsDto } from './dto/generate-questions.dto';
import { ManualUnlockDto } from './dto/manual-unlock.dto';
import { VerifyPhotoDto } from './dto/verify-photo.dto';
import {
  VerificationAttempt,
  XpBreakdown,
} from './entities/verification-attempt.entity';
import { GamificationService } from '../gamification/gamification.service';
import { CompleteActivityDto } from './dto/complete-activity.dto';

// Minutos de espera por modo en desbloqueo manual
const MANUAL_UNLOCK_WAIT: Record<RoutineMode, number> = {
  [RoutineMode.FLEXIBLE]: 0,
  [RoutineMode.NORMAL]: 5,
  [RoutineMode.STRICT]: 10,
};

// XP base por concepto
const XP_BASE_VERIFICATION = 50;
const XP_PER_CORRECT_QUESTION = 10;
const XP_POMODORO_BONUS = 20;

@Injectable()
export class VerificationService {
  constructor(
    @InjectRepository(Activity)
    private readonly activityRepo: Repository<Activity>,
    @InjectRepository(VerificationAttempt)
    private readonly attemptRepo: Repository<VerificationAttempt>,
    private readonly azureOpenAIService: AzureOpenAIService,
    private readonly storageService: SupabaseStorageService,
    private readonly gamificationService: GamificationService,
  ) {}

  // VERIFICACION POR FOTO //

  async verifyPhoto(
    user: User,
    dto: VerifyPhotoDto,
    file: Express.Multer.File,
  ): Promise<VerificationAttempt> {
    const activity = await this.getActivityOrFail(dto.activityId, user.id);
    this.assertVerificationAllowed(activity, [
      VerificationMethod.PHOTO,
      VerificationMethod.BOTH,
    ]);

    const extension = file.mimetype.split('/')[1] ?? 'jpg';
    const path = `${user.id}_${activity.id}_${Date.now()}.${extension}`;
    const photoUrl = await this.storageService.uploadBuffer(
      file.buffer,
      file.mimetype,
      path,
    );

    const analysis = await this.azureOpenAIService.analyzePhoto(
      file.buffer.toString('base64'),
      file.mimetype,
      activity.title,
      activity.description,
    );

    const attempt = await this.getOrCreateAttempt(activity, user.id);
    attempt.photoUrl = photoUrl;
    attempt.photoApproved = analysis.approved;

    if (!analysis.approved) {
      attempt.attemptCount += 1;
    }

    if (activity.verificationMethod === VerificationMethod.PHOTO) {
      attempt.approved = analysis.approved;
      if (analysis.approved) {
        await this.completeActivity(activity, user, attempt);
      }
    }

    return this.attemptRepo.save(attempt);
  }

  // GENERACION DE PREGUNTAS //

  async generateQuestions(
    user: User,
    dto: GenerateQuestionsDto,
  ): Promise<{ questions: string[] }> {
    const activity = await this.getActivityOrFail(dto.activityId, user.id);
    this.assertVerificationAllowed(activity, [
      VerificationMethod.QUESTIONS,
      VerificationMethod.BOTH,
    ]);

    const { questions } = await this.azureOpenAIService.generateQuestions(
      activity.title,
      activity.description,
    );

    // Guardar preguntas en el intento para poder evaluarlas despues
    const attempt = await this.getOrCreateAttempt(activity, user.id);
    attempt.questionsGenerated = questions;
    attempt.totalQuestions = questions.length;
    await this.attemptRepo.save(attempt);

    return { questions };
  }

  // EVALUACION DE RESPUESTAS //

  async evaluateQuestions(
    user: User,
    dto: EvaluateQuestionsDto,
  ): Promise<VerificationAttempt> {
    const activity = await this.getActivityOrFail(dto.activityId, user.id);
    this.assertVerificationAllowed(activity, [
      VerificationMethod.QUESTIONS,
      VerificationMethod.BOTH,
    ]);

    const attempt = await this.getActiveAttempt(activity.id, user.id);

    if (
      !attempt.questionsGenerated ||
      attempt.questionsGenerated.length === 0
    ) {
      throw new BadRequestException(
        'Primero debes generar las preguntas antes de evaluarlas',
      );
    }

    const evaluation = await this.azureOpenAIService.evaluateAnswers(
      activity.title,
      activity.description,
      attempt.questionsGenerated,
      dto.answers,
    );

    attempt.questionsAnswered = dto.answers;
    attempt.correctAnswers = evaluation.correctCount;

    const questionsApproved =
      evaluation.correctCount >=
      Math.ceil(
        attempt.questionsGenerated.length / 2, // aprobado con al menos 50% correctas
      );

    // Sumar un intento fallido si reprueban las preguntas
    if (!questionsApproved) {
      attempt.attemptCount += 1;
    }

    // Resolver aprobacion segun metodo
    if (activity.verificationMethod === VerificationMethod.QUESTIONS) {
      attempt.approved = questionsApproved;
      if (questionsApproved) {
        await this.completeActivity(activity, user, attempt);
      }
    } else if (activity.verificationMethod === VerificationMethod.BOTH) {
      // En modo BOTH necesita foto aprobada Y preguntas aprobadas
      const photoOk = attempt.photoApproved === true;
      attempt.approved = photoOk && questionsApproved;
      if (attempt.approved) {
        await this.completeActivity(activity, user, attempt);
      }
    }

    return this.attemptRepo.save(attempt);
  }

  // DESBLOQUEO MANUAL //

  async manualUnlock(
    user: User,
    dto: ManualUnlockDto,
  ): Promise<{ waitMinutes: number; message: string }> {
    const activity = await this.getActivityOrFail(dto.activityId, user.id);

    if (activity.status === ActivityStatus.COMPLETED) {
      throw new BadRequestException('La actividad ya fue completada');
    }

    const waitMinutes = MANUAL_UNLOCK_WAIT[activity.routineMode];

    // Registrar el intento como desbloqueo manual
    const attempt = await this.getOrCreateAttempt(activity, user.id, true);
    attempt.manualUnlock = true;
    attempt.approved = false;
    attempt.xpBreakdown = {
      verification: 0,
      questions: 0,
      pomodoro: 0,
      total: 0,
    };
    await this.attemptRepo.save(attempt);

    // En modo estricto la actividad queda como NOT_COMPLETED
    // En flexible y normal queda completed pero sin XP (manualUnlock = true)
    if (activity.routineMode === RoutineMode.STRICT) {
      await this.activityRepo.update(activity.id, {
        status: ActivityStatus.NOT_COMPLETED,
        completedAt: new Date(),
        xpEarned: 0,
      });
    } else {
      await this.activityRepo.update(activity.id, {
        status: ActivityStatus.COMPLETED,
        completedAt: new Date(),
        xpEarned: 0,
      });
    }

    const modeMessages: Record<RoutineMode, string> = {
      [RoutineMode.FLEXIBLE]:
        'Desbloqueo inmediato aplicado. La actividad se registró como no verificada.',
      [RoutineMode.NORMAL]:
        'Desbloqueo en 5 minutos. La actividad se registró como no verificada.',
      [RoutineMode.STRICT]:
        'Desbloqueo en 10 minutos. La actividad se registró como no completada.',
    };

    return {
      waitMinutes,
      message: modeMessages[activity.routineMode],
    };
  }

  // HELPERS PRIVADOS //

  private async getActivityOrFail(
    activityId: string,
    userId: string,
  ): Promise<Activity> {
    const activity = await this.activityRepo.findOne({
      where: { id: activityId, userId },
    });

    if (!activity) {
      throw new NotFoundException('Actividad no encontrada');
    }

    if (activity.status === ActivityStatus.COMPLETED) {
      throw new BadRequestException('La actividad ya fue completada');
    }

    if (activity.status === ActivityStatus.NOT_COMPLETED) {
      throw new BadRequestException(
        'La actividad ya fue marcada como no completada',
      );
    }

    return activity;
  }

  // Valida que el metodo de verificacion de la actividad sea compatible con la operacion
  private assertVerificationAllowed(
    activity: Activity,
    allowed: VerificationMethod[],
  ): void {
    if (!allowed.includes(activity.verificationMethod)) {
      throw new BadRequestException(
        'El método de verificación no corresponde a esta actividad',
      );
    }
  }

  // Busca el intento activo (no aprobado, no manual) o crea uno nuevo
  private async getOrCreateAttempt(
    activity: Activity,
    userId: string,
    ignoreLimit: boolean = false,
  ): Promise<VerificationAttempt> {
    const existing = await this.attemptRepo.findOne({
      where: {
        activityId: activity.id,
        userId,
        approved: false,
        manualUnlock: false,
      },
    });

    if (existing) {
      if (existing.attemptCount >= 3 && !ignoreLimit) {
        throw new ForbiddenException(
          'Has alcanzado el límite de 3 intentos de verificación',
        );
      }
      return existing;
    }

    return this.attemptRepo.create({
      activityId: activity.id,
      userId,
      verificationMethod: activity.verificationMethod,
      approved: false,
      manualUnlock: false,
      attemptCount: 0,
    });
  }

  // Como getOrCreateAttempt pero lanza error si no existe (para evaluacion)
  private async getActiveAttempt(
    activityId: string,
    userId: string,
  ): Promise<VerificationAttempt> {
    const attempt = await this.attemptRepo.findOne({
      where: { activityId, userId, approved: false, manualUnlock: false },
    });

    if (!attempt) {
      throw new BadRequestException(
        'No se encontró un intento de verificación activo para esta actividad',
      );
    }

    if (attempt.attemptCount >= 3) {
      throw new ForbiddenException(
        'Has alcanzado el límite de 3 intentos de verificación',
      );
    }

    return attempt;
  }

  // Marca la actividad como completada y calcula XP
  private async completeActivity(
    activity: Activity,
    user: User,
    attempt: VerificationAttempt,
  ): Promise<void> {
    const xpBreakdown = this.calculateXp(activity, attempt, user);
    attempt.xpBreakdown = xpBreakdown;

    await this.activityRepo.update(activity.id, {
      status: ActivityStatus.COMPLETED,
      completedAt: new Date(),
      xpEarned: xpBreakdown.total,
      photoUrl: attempt.photoUrl ?? undefined,
    });

    // Aplica XP al usuario y evalúa racha una vez persistida la actividad
    await this.gamificationService.applyXp(user, xpBreakdown);
  }

  private calculateXp(
    activity: Activity,
    attempt: VerificationAttempt,
    user: User,
  ): XpBreakdown {
    // En modo estricto, si falta alguna verificacion no se otorga XP
    if (activity.routineMode === RoutineMode.STRICT) {
      const photoOk =
        activity.verificationMethod !== VerificationMethod.PHOTO &&
        activity.verificationMethod !== VerificationMethod.BOTH
          ? true
          : attempt.photoApproved === true;

      const questionsOk =
        activity.verificationMethod !== VerificationMethod.QUESTIONS &&
        activity.verificationMethod !== VerificationMethod.BOTH
          ? true
          : (attempt.correctAnswers ?? 0) >=
            Math.ceil((attempt.totalQuestions ?? 0) / 2);

      if (!photoOk || !questionsOk) {
        return { verification: 0, questions: 0, pomodoro: 0, total: 0 };
      }
    }

    const verification = XP_BASE_VERIFICATION;
    const questions = (attempt.correctAnswers ?? 0) * XP_PER_CORRECT_QUESTION;
    const pomodoro =
      activity.timerType === TimerType.POMODORO && activity.timeWorked > 0
        ? XP_POMODORO_BONUS
        : 0;

    // El bono de Pomodoro solo aplica si el usuario tiene recompensas habilitadas
    const pomodoroFinal = user.rewardsEnabled ? pomodoro : 0;
    const verificationFinal = user.rewardsEnabled ? verification : 0;
    const questionsFinal = user.rewardsEnabled ? questions : 0;

    return {
      verification: verificationFinal,
      questions: questionsFinal,
      pomodoro: pomodoroFinal,
      total: verificationFinal + questionsFinal + pomodoroFinal,
    };
  }

  async completeWithoutVerification(
    user: User,
    dto: CompleteActivityDto,
  ): Promise<Activity> {
    const activity = await this.getActivityOrFail(dto.activityId, user.id);

    if (activity.verificationMethod !== VerificationMethod.NONE) {
      throw new BadRequestException(
        'Esta actividad requiere verificación para completarse',
      );
    }

    await this.activityRepo.update(activity.id, {
      status: ActivityStatus.COMPLETED,
      completedAt: new Date(),
      xpEarned: 0,
    });

    return this.activityRepo.findOneOrFail({ where: { id: activity.id } });
  }
}
