import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UsersService } from '../users/users.service';
import { CreateActivityDto } from './dto/create-activity.dto';
import { QueryActivityDto } from './dto/query-activity.dto';
import { UpdateActivityDto } from './dto/update-activity.dto';
import {
  Activity,
  ActivityStatus,
  RoutineMode,
  TimerType,
  VerificationMethod,
} from './entities/activity.entity';
import { GoogleCalendarService } from '../google-calendar/google-calendar.service';

@Injectable()
export class ActivitiesService {
  constructor(
    @InjectRepository(Activity)
    private readonly activityRepo: Repository<Activity>,
    private readonly usersService: UsersService,
    private readonly googleCalendarService: GoogleCalendarService,
  ) {}

  async create(userId: string, dto: CreateActivityDto): Promise<Activity> {
    const user = await this.usersService.findById(userId);

    const routineMode = user.routineMode as unknown as RoutineMode;

    const verificationMethod =
      routineMode === RoutineMode.STRICT
        ? VerificationMethod.BOTH
        : (dto.verificationMethod ?? VerificationMethod.NONE);

    // Detecta conflicto de horario
    if (!dto.forceCreate) {
      const conflict = await this.checkConflict(
        userId,
        new Date(dto.startDatetime),
        dto.estimatedDuration,
      );

      if (conflict) {
        throw new ConflictException({
          message: 'Conflicto de horario con otra actividad',
          conflict,
        });
      }
    }

    const activity = this.activityRepo.create({
      ...dto,
      startDatetime: new Date(dto.startDatetime),
      userId,
      routineMode,
      verificationMethod,
      priority: dto.priority ?? undefined,
      pomodoroConfig: dto.pomodoroConfig ?? null,
      blockedAppsEnabled: dto.blockedAppsEnabled ?? false,
    });

    const saved = await this.activityRepo.save(activity);
    void this.googleCalendarService.syncActivity(userId, saved, 'create');
    return saved;
  }

  async findAll(userId: string, query: QueryActivityDto): Promise<Activity[]> {
    const qb = this.activityRepo
      .createQueryBuilder('activity')
      .where('activity.user_id = :userId', { userId });

    if (query.date) {
      // Filtrar por día exacto en UTC
      const start = new Date(`${query.date}T00:00:00.000Z`);
      const end = new Date(`${query.date}T23:59:59.999Z`);
      qb.andWhere('activity.start_datetime BETWEEN :start AND :end', {
        start,
        end,
      });
    } else if (query.from || query.to) {
      if (query.from) {
        qb.andWhere('activity.start_datetime >= :from', {
          from: new Date(`${query.from}T00:00:00.000Z`),
        });
      }
      if (query.to) {
        qb.andWhere('activity.start_datetime <= :to', {
          to: new Date(`${query.to}T23:59:59.999Z`),
        });
      }
    } else {
      // Default: día actual
      const today = new Date().toISOString().split('T')[0];
      const start = new Date(`${today}T00:00:00.000Z`);
      const end = new Date(`${today}T23:59:59.999Z`);
      qb.andWhere('activity.start_datetime BETWEEN :start AND :end', {
        start,
        end,
      });
    }

    if (query.status) {
      qb.andWhere('activity.status = :status', { status: query.status });
    }

    if (query.priority) {
      qb.andWhere('activity.priority = :priority', {
        priority: query.priority,
      });
    }

    qb.orderBy('activity.start_datetime', 'ASC');

    const activities = await qb.getMany();

    // Marca como overdue las actividades pendientes cuyo tiempo ya pasó
    return this.markOverdue(activities);
  }

  async findOne(userId: string, id: string): Promise<Activity> {
    const activity = await this.activityRepo.findOne({
      where: { id, userId },
    });

    if (!activity) {
      throw new NotFoundException('Actividad no encontrada');
    }

    // También aplica overdue al consultar una sola actividad
    const [updated] = await this.markOverdue([activity]);
    return updated;
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateActivityDto,
  ): Promise<Activity> {
    const activity = await this.findOne(userId, id);

    if (activity.status === ActivityStatus.COMPLETED) {
      throw new ForbiddenException(
        'No se puede editar una actividad ya completada',
      );
    }

    // Si se cambia el timerType a algo distinto de pomodoro, limpiar pomodoroConfig
    if (dto.timerType && dto.timerType !== TimerType.POMODORO) {
      dto.pomodoroConfig = undefined;
    }

    // Fuerza el método de verificación a 'BOTH' si la rutina es estricta
    if (activity.routineMode === RoutineMode.STRICT && dto.verificationMethod) {
      dto.verificationMethod = VerificationMethod.BOTH;
    }

    // Detecta conflicto de horario excluyendo la actividad actual
    if (!dto.forceCreate) {
      const newStart = dto.startDatetime
        ? new Date(dto.startDatetime)
        : activity.startDatetime;
      const newDuration = dto.estimatedDuration ?? activity.estimatedDuration;

      const conflict = await this.checkConflict(
        userId,
        newStart,
        newDuration,
        id,
      );

      if (conflict) {
        throw new ConflictException({
          message: 'Conflicto de horario con otra actividad',
          conflict,
        });
      }
    }

    Object.assign(activity, {
      ...dto,
      startDatetime: dto.startDatetime
        ? new Date(dto.startDatetime)
        : activity.startDatetime,
    });

    const saved = await this.activityRepo.save(activity);
    void this.googleCalendarService.syncActivity(userId, saved, 'update');
    return saved;
  }

  async remove(userId: string, id: string): Promise<void> {
    const activity = await this.findOne(userId, id);
    void this.googleCalendarService.syncActivity(userId, activity, 'delete');
    await this.activityRepo.remove(activity);
  }

  // Actualiza a overdue en BD las actividades pendientes cuyo horario ya venció
  private async markOverdue(activities: Activity[]): Promise<Activity[]> {
    const now = new Date();
    const toUpdate: Activity[] = [];

    for (const activity of activities) {
      if (activity.status !== ActivityStatus.PENDING) continue;

      const endTime = new Date(
        activity.startDatetime.getTime() + activity.estimatedDuration * 60_000,
      );

      if (endTime < now) {
        activity.status = ActivityStatus.OVERDUE;
        toUpdate.push(activity);
      }
    }

    if (toUpdate.length > 0) {
      await this.activityRepo.save(toUpdate);
    }

    return activities;
  }

  // Verifica si la nueva actividad (o la editada) choca en horario con alguna existente
  private async checkConflict(
    userId: string,
    startDatetime: Date,
    estimatedDuration: number,
    excludeId?: string,
  ): Promise<Activity | null> {
    const endDatetime = new Date(
      startDatetime.getTime() + estimatedDuration * 60_000,
    );

    const qb = this.activityRepo
      .createQueryBuilder('activity')
      .where('activity.user_id = :userId', { userId })
      .andWhere('activity.status != :completed', {
        completed: ActivityStatus.COMPLETED,
      })
      .andWhere('activity.start_datetime < :end', { end: endDatetime })
      .andWhere(
        "activity.start_datetime + (activity.estimated_duration * interval '1 minute') > :start",
        { start: startDatetime },
      );

    if (excludeId) {
      qb.andWhere('activity.id != :excludeId', { excludeId });
    }

    return qb.getOne();
  }
}
