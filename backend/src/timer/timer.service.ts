import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  Activity,
  ActivityStatus,
  PomodoroConfig,
  TimerType,
} from '../activities/entities/activity.entity';
import { User } from '../users/entities/user.entity';
import { PauseTimerDto } from './dto/pause-timer.dto';
import { StartTimerDto } from './dto/start-timer.dto';
import {
  PomodoroPhase,
  TimerSession,
  TimerStatus,
} from './entities/timer-session.entity';

@Injectable()
export class TimerService {
  constructor(
    @InjectRepository(TimerSession)
    private readonly timerRepo: Repository<TimerSession>,
    @InjectRepository(Activity)
    private readonly activityRepo: Repository<Activity>,
  ) {}

  async start(user: User, dto: StartTimerDto): Promise<TimerSession> {
    const activity = await this.activityRepo.findOne({
      where: { id: dto.activityId, userId: user.id },
    });

    if (!activity) {
      throw new NotFoundException('Actividad no encontrada');
    }

    const existing = await this.timerRepo.findOne({
      where: [
        {
          activityId: dto.activityId,
          userId: user.id,
          status: TimerStatus.RUNNING,
        },
        {
          activityId: dto.activityId,
          userId: user.id,
          status: TimerStatus.PAUSED,
        },
      ],
    });

    if (existing) {
      throw new ConflictException(
        'Ya existe una sesión activa o pausada para esta actividad',
      );
    }

    const timerType: TimerType =
      activity.timerType !== TimerType.NONE
        ? activity.timerType
        : ((dto.timerType as TimerType) ?? TimerType.SIMPLE);
    const now = new Date();

    let pomodoroConfig: PomodoroConfig | null = null;
    if (timerType === TimerType.POMODORO) {
      // Resolver config efectiva y congelarla en la sesión
      pomodoroConfig = activity.pomodoroConfig ?? {
        workMinutes: user.pomodoroWorkMinutes,
        shortBreakMinutes: user.pomodoroShortBreak,
        longBreakMinutes: user.pomodoroLongBreak,
        cyclesBeforeLongBreak: user.pomodoroCycles,
      };
    }

    const session = this.timerRepo.create({
      activityId: dto.activityId,
      userId: user.id,
      timerType,
      status: TimerStatus.RUNNING,
      startedAt: now,
      accumulatedSeconds: 0,
      pomodoroConfig,
      currentCycle: 1,
      completedCycles: 0,
      currentPhase:
        timerType === TimerType.POMODORO ? PomodoroPhase.WORK : null,
      phaseStartedAt: timerType === TimerType.POMODORO ? now : null,
    });

    // Marcar actividad como en progreso
    await this.activityRepo.update(activity.id, {
      status: ActivityStatus.IN_PROGRESS,
    });
    return this.timerRepo.save(session);
  }

  async pause(
    user: User,
    sessionId: string,
    dto: PauseTimerDto,
  ): Promise<TimerSession> {
    const session = await this.findSessionOrFail(sessionId, user.id);

    if (session.status !== TimerStatus.RUNNING) {
      throw new BadRequestException('El temporizador no está en ejecución');
    }

    const now = new Date();
    const secondsSinceLastStart = Math.floor(
      (now.getTime() - session.startedAt.getTime()) / 1000,
    );

    const updates: Partial<TimerSession> = {
      status: TimerStatus.PAUSED,
      pausedAt: now,
      accumulatedSeconds: session.accumulatedSeconds + secondsSinceLastStart,
    };

    // Actualizar tracking de fase Pomodoro si se envió
    if (session.timerType === TimerType.POMODORO) {
      if (dto.currentPhase !== undefined)
        updates.currentPhase = dto.currentPhase;
      if (dto.currentCycle !== undefined)
        updates.currentCycle = dto.currentCycle;
      if (dto.completedCycles !== undefined)
        updates.completedCycles = dto.completedCycles;
    }

    await this.timerRepo.update(sessionId, updates);
    return this.timerRepo.findOneOrFail({ where: { id: sessionId } });
  }

  async resume(user: User, sessionId: string): Promise<TimerSession> {
    const session = await this.findSessionOrFail(sessionId, user.id);

    if (session.status !== TimerStatus.PAUSED) {
      throw new BadRequestException('El temporizador no está pausado');
    }

    const now = new Date();
    const phaseStartedAt = session.phaseStartedAt && session.pausedAt
      ? new Date(
          session.phaseStartedAt.getTime() +
            Math.max(0, now.getTime() - session.pausedAt.getTime()),
        )
      : session.phaseStartedAt;

    await this.timerRepo.update(sessionId, {
      status: TimerStatus.RUNNING,
      startedAt: now,
      pausedAt: null,
      phaseStartedAt,
    });

    return this.timerRepo.findOneOrFail({ where: { id: sessionId } });
  }

  async finish(user: User, sessionId: string): Promise<TimerSession> {
    const session = await this.findSessionOrFail(sessionId, user.id);

    if (session.status === TimerStatus.FINISHED) {
      throw new BadRequestException('El temporizador ya fue finalizado');
    }

    const now = new Date();
    let totalSeconds = session.accumulatedSeconds;

    if (session.status === TimerStatus.RUNNING) {
      totalSeconds += Math.floor(
        (now.getTime() - session.startedAt.getTime()) / 1000,
      );
    }

    await this.timerRepo.update(sessionId, {
      status: TimerStatus.FINISHED,
      finishedAt: now,
      accumulatedSeconds: totalSeconds,
    });

    // Acumular timeWorked en la actividad
    await this.activityRepo
      .createQueryBuilder()
      .update(Activity)
      .set({ timeWorked: () => `time_worked + ${totalSeconds}` })
      .where('id = :id', { id: session.activityId })
      .execute();
    return this.timerRepo.findOneOrFail({ where: { id: sessionId } });
  }

  async nextPhase(user: User, sessionId: string): Promise<TimerSession> {
    const session = await this.findSessionOrFail(sessionId, user.id);

    if (session.timerType !== TimerType.POMODORO) {
      throw new BadRequestException('Esta sesión no es de tipo Pomodoro');
    }

    if (session.status === TimerStatus.FINISHED) {
      throw new BadRequestException('El temporizador ya fue finalizado');
    }

    const now = new Date();
    const updates: Partial<TimerSession> = {
      phaseStartedAt: now,
    };

    // Si estaba corriendo, guardamos el tiempo acumulado antes de saltar
    if (session.status === TimerStatus.RUNNING) {
      const secondsSinceLastStart = Math.floor(
        (now.getTime() - session.startedAt.getTime()) / 1000,
      );
      updates.accumulatedSeconds =
        session.accumulatedSeconds + secondsSinceLastStart;
      updates.startedAt = now;
    }

    const currentPhase = session.currentPhase;
    // Fallback a 4 ciclos si no hay config
    const config =
      session.pomodoroConfig ?? ({ cyclesBeforeLongBreak: 4 } as any);
    const maxCycles = config.cyclesBeforeLongBreak;

    if (currentPhase === PomodoroPhase.WORK) {
      // De Trabajo pasa a Descanso
      const nextCompletedCycles = session.completedCycles + 1;
      updates.completedCycles = nextCompletedCycles;

      if (nextCompletedCycles % maxCycles === 0) {
        updates.currentPhase = PomodoroPhase.LONG_BREAK;
      } else {
        updates.currentPhase = PomodoroPhase.SHORT_BREAK;
      }
    } else {
      // De Descanso (cualquiera) vuelve a Trabajo
      updates.currentPhase = PomodoroPhase.WORK;
      updates.currentCycle = session.currentCycle + 1;
    }

    await this.timerRepo.update(sessionId, updates);
    return this.timerRepo.findOneOrFail({ where: { id: sessionId } });
  }

  async getState(user: User, activityId: string): Promise<TimerSession> {
    const session = await this.timerRepo.findOne({
      where: { activityId, userId: user.id },
      order: { createdAt: 'DESC' },
    });

    if (!session) {
      throw new NotFoundException(
        'No se encontró sesión de temporizador para esta actividad',
      );
    }

    return session;
  }

  private async findSessionOrFail(
    sessionId: string,
    userId: string,
  ): Promise<TimerSession> {
    const session = await this.timerRepo.findOne({ where: { id: sessionId } });

    if (!session) {
      throw new NotFoundException('Sesión de temporizador no encontrada');
    }

    if (session.userId !== userId) {
      throw new ForbiddenException('No tienes acceso a esta sesión');
    }

    return session;
  }
}
