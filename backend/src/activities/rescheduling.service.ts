import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { toZonedTime, fromZonedTime } from 'date-fns-tz';
import { endOfDay, startOfDay, addMinutes } from 'date-fns';
import { Activity, ActivityStatus } from './entities/activity.entity';
import { User } from '../users/entities/user.entity';
import { NotificationsService } from '../notifications/notifications.service';

export interface ReschedulingResult {
  rescheduled: number; // actividades desplazadas en horario
  markedOverdue: number; // actividades que no cupieron en el dia
}

export interface NextSlotResult {
  suggestedDatetime: Date; // UTC
}

@Injectable()
export class ReschedulingService {
  private readonly logger = new Logger(ReschedulingService.name);

  constructor(
    @InjectRepository(Activity)
    private readonly activityRepo: Repository<Activity>,

    @InjectRepository(User)
    private readonly userRepo: Repository<User>,

    private readonly notificationsService: NotificationsService,
  ) {}

  // Llamado por el cron. Detecta usuarios afectados y ejecuta el desplazamiento.
  async runForAllUsers(): Promise<void> {
    const now = new Date();

    // Usuarios que tienen al menos una actividad pending cuyo tiempo ya vencio
    const affected = await this.activityRepo
      .createQueryBuilder('activity')
      .select('DISTINCT activity.user_id', 'userId')
      .where('activity.status = :status', { status: ActivityStatus.PENDING })
      .andWhere(
        `activity.start_datetime + (activity.estimated_duration * interval '1 minute') <= :now`,
        { now },
      )
      .getRawMany<{ userId: string }>();

    for (const { userId } of affected) {
      try {
        await this.runForUser(userId, now);
      } catch (error) {
        // Un fallo por usuario no detiene al resto
        this.logger.error(
          `Error reorganizando actividades del usuario ${userId}`,
          error,
        );
      }
    }
  }

  // Logica central de reorganizacion para un usuario especifico.
  async runForUser(userId: string, now: Date): Promise<ReschedulingResult> {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) return { rescheduled: 0, markedOverdue: 0 };

    const timezone = user.timezone;

    // 1. Marcar como overdue las actividades vencidas que siguen en pending
    const vencidas = await this.activityRepo
      .createQueryBuilder('activity')
      .where('activity.user_id = :userId', { userId })
      .andWhere('activity.status = :status', { status: ActivityStatus.PENDING })
      .andWhere(
        `activity.start_datetime + (activity.estimated_duration * interval '1 minute') <= :now`,
        { now },
      )
      .getMany();

    if (vencidas.length > 0) {
      await this.activityRepo.save(
        vencidas.map((a) => ({
          ...a,
          status: ActivityStatus.OVERDUE,
          overdueAt: now,
        })),
      );
    }

    // 2. Tomar todas las actividades pending del mismo dia (en timezone del usuario),
    // ordenadas por startDatetime ASC
    const nowZoned = toZonedTime(now, timezone);
    const dayStart = fromZonedTime(startOfDay(nowZoned), timezone); // UTC
    const dayEnd = fromZonedTime(endOfDay(nowZoned), timezone); // UTC

    const pendientes = await this.activityRepo
      .createQueryBuilder('activity')
      .where('activity.user_id = :userId', { userId })
      .andWhere('activity.status = :status', { status: ActivityStatus.PENDING })
      .andWhere('activity.start_datetime >= :dayStart', { dayStart })
      .andWhere('activity.start_datetime <= :dayEnd', { dayEnd })
      .orderBy('activity.start_datetime', 'ASC')
      .getMany();

    if (pendientes.length === 0) {
      return { rescheduled: 0, markedOverdue: vencidas.length };
    }

    // 3. Desplazar en cadena: cada actividad empieza donde termina la anterior
    // El punto de partida es "ahora" (redondeado al minuto siguiente)
    let cursor = new Date(now);
    cursor.setSeconds(0, 0);
    cursor = addMinutes(cursor, 1);

    const aDesplazar: Activity[] = [];
    const aNuevasOverdue: Activity[] = [];

    for (const actividad of pendientes) {
      const nuevoInicio = new Date(cursor);
      const nuevoFin = addMinutes(nuevoInicio, actividad.estimatedDuration);

      if (nuevoFin > dayEnd) {
        // No cabe en el dia: pasa a overdue
        aNuevasOverdue.push({
          ...actividad,
          status: ActivityStatus.OVERDUE,
          overdueAt: now,
        });
      } else {
        // Cabe: desplazar
        aDesplazar.push({
          ...actividad,
          startDatetime: nuevoInicio,
        });
        cursor = nuevoFin; // el siguiente empieza donde esta termina
      }
    }

    // 4. Persistir todo en una sola operacion
    const toSave = [...aDesplazar, ...aNuevasOverdue];
    if (toSave.length > 0) {
      await this.activityRepo.save(toSave);
    }

    const result: ReschedulingResult = {
      rescheduled: aDesplazar.length,
      markedOverdue: vencidas.length + aNuevasOverdue.length,
    };

    // 5. Notificar al usuario si hubo cambios
    if (result.rescheduled > 0 || result.markedOverdue > 0) {
      await this.notificationsService.sendReschedulingNotification(
        userId,
        result,
      );
    }

    return result;
  }

  // Busca el siguiente hueco disponible para una actividad overdue,
  // a partir de ahora, respetando actividades existentes del usuario.
  async suggestNextSlot(
    activityId: string,
    userId: string,
  ): Promise<NextSlotResult> {
    const activity = await this.findOverdueActivity(activityId, userId);
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('Usuario no encontrado');

    const timezone = user.timezone;
    const now = new Date();

    // Candidato inicial: proximo minuto desde ahora
    let candidate = new Date(now);
    candidate.setSeconds(0, 0);
    candidate = addMinutes(candidate, 1);

    // Tomar todas las actividades futuras del usuario que puedan colisionar,
    // ordenadas por startDatetime ASC — buscamos hasta 30 dias adelante
    const horizon = addMinutes(now, 30 * 24 * 60);
    const futuras = await this.activityRepo
      .createQueryBuilder('activity')
      .where('activity.user_id = :userId', { userId })
      .andWhere('activity.status IN (:...statuses)', {
        statuses: [ActivityStatus.PENDING, ActivityStatus.IN_PROGRESS],
      })
      .andWhere('activity.start_datetime >= :now', { now })
      .andWhere('activity.start_datetime <= :horizon', { horizon })
      .andWhere('activity.id != :activityId', { activityId })
      .orderBy('activity.start_datetime', 'ASC')
      .getMany();

    // Iterar buscando un hueco donde la actividad quepa sin solaparse
    for (let i = 0; i <= futuras.length; i++) {
      const candidateEnd = addMinutes(candidate, activity.estimatedDuration);

      // Verificar que no solape con ninguna actividad futura
      const solapa = futuras.find((a) => {
        const aEnd = addMinutes(a.startDatetime, a.estimatedDuration);
        return candidate < aEnd && candidateEnd > a.startDatetime;
      });

      if (!solapa) {
        // Verificar que el candidato no caiga fuera del horario "razonable" del dia
        // (entre 06:00 y 23:00 en timezone del usuario)
        const candidateZoned = toZonedTime(candidate, timezone);
        const hour = candidateZoned.getHours();

        if (hour >= 6 && hour < 23) {
          return { suggestedDatetime: candidate };
        }

        // Si esta fuera del horario razonable, saltar al dia siguiente a las 08:00
        const nextDay = toZonedTime(addMinutes(candidate, 24 * 60), timezone);
        nextDay.setHours(8, 0, 0, 0);
        candidate = fromZonedTime(nextDay, timezone);
        continue;
      }

      // Hay solape: mover el candidato al fin de la actividad que solapa
      candidate = addMinutes(solapa.startDatetime, solapa.estimatedDuration);
    }

    // Fallback: si no encontro hueco en 30 dias (caso extremo), devuelve manana a las 08:00
    const tomorrow = toZonedTime(addMinutes(now, 24 * 60), timezone);
    tomorrow.setHours(8, 0, 0, 0);
    return { suggestedDatetime: fromZonedTime(tomorrow, timezone) };
  }

  // Reprograma una actividad overdue a una fecha/hora concreta.
  async rescheduleActivity(
    activityId: string,
    userId: string,
    newDatetime: Date,
  ): Promise<Activity> {
    const activity = await this.findOverdueActivity(activityId, userId);

    activity.startDatetime = newDatetime;
    activity.status = ActivityStatus.PENDING;
    activity.overdueAt = null;
    activity.overdueNotifiedAt = null;
    activity.notifiedAt = null; // para que el cron de recordatorios la retome

    return this.activityRepo.save(activity);
  }

  // Marca una actividad overdue como overdue_postponed.
  async postponeActivity(
    activityId: string,
    userId: string,
  ): Promise<Activity> {
    const activity = await this.findOverdueActivity(activityId, userId);

    activity.status = ActivityStatus.OVERDUE_POSTPONED;

    return this.activityRepo.save(activity);
  }

  // Busca actividades overdue o overdue_postponed del usuario con paginacion.
  async findOverdue(
    userId: string,
    page: number,
    limit: number,
  ): Promise<{ data: Activity[]; total: number }> {
    const [data, total] = await this.activityRepo.findAndCount({
      where: {
        userId,
        status: In([ActivityStatus.OVERDUE, ActivityStatus.OVERDUE_POSTPONED]),
      },
      order: { overdueAt: 'ASC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return { data, total };
  }

  // Guard compartido: verifica que la actividad existe, pertenece al usuario
  // y esta en un estado gestionable (overdue o overdue_postponed).
  private async findOverdueActivity(
    activityId: string,
    userId: string,
  ): Promise<Activity> {
    const activity = await this.activityRepo.findOne({
      where: { id: activityId, userId },
    });

    if (!activity) throw new NotFoundException('Actividad no encontrada');

    if (
      activity.status !== ActivityStatus.OVERDUE &&
      activity.status !== ActivityStatus.OVERDUE_POSTPONED
    ) {
      throw new BadRequestException(
        'Solo se pueden gestionar actividades atrasadas',
      );
    }

    return activity;
  }
}
