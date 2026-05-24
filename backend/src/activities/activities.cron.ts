import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, IsNull, Not, LessThanOrEqual } from 'typeorm';
import { subHours } from 'date-fns';
import { ReschedulingService } from './rescheduling.service';
import { NotificationsService } from '../notifications/notifications.service';
import { Activity, ActivityStatus } from './entities/activity.entity';

@Injectable()
export class ActivitiesCron {
  private readonly logger = new Logger(ActivitiesCron.name);

  constructor(
    private readonly reschedulingService: ReschedulingService,
    private readonly notificationsService: NotificationsService,

    @InjectRepository(Activity)
    private readonly activityRepo: Repository<Activity>,
  ) {}

  // Cada 5 minutos: detecta actividades vencidas y reorganiza la agenda
  @Cron(CronExpression.EVERY_5_MINUTES)
  async handleDailyRescheduling(): Promise<void> {
    this.logger.log('Ejecutando reorganizacion automatica de actividades');
    try {
      await this.reschedulingService.runForAllUsers();
    } catch (error) {
      this.logger.error('Error en cron de reorganizacion', error);
    }
  }

  // Cada hora: envia recordatorio a usuarios con actividades atrasadas
  // sin gestion por mas de 24 horas
  @Cron(CronExpression.EVERY_HOUR)
  async handleOverdueReminder(): Promise<void> {
    this.logger.log('Verificando actividades atrasadas sin gestion');
    try {
      const threshold = subHours(new Date(), 24);

      // Actividades overdue o overdue_postponed con overdueAt hace mas de 24h
      // y que aun no recibieron el recordatorio de 24h (overdueNotifiedAt null)
      const actividades = await this.activityRepo.find({
        where: {
          status: In([
            ActivityStatus.OVERDUE,
            ActivityStatus.OVERDUE_POSTPONED,
          ]),
          overdueAt: Not(IsNull()) && LessThanOrEqual(threshold),
          reminder24hSent: false,
        },
        select: ['id', 'userId', 'title', 'overdueAt'],
      });

      // Agrupar por usuario para enviar una sola notificacion por usuario
      const porUsuario = new Map<string, Activity[]>();
      for (const actividad of actividades) {
        const lista = porUsuario.get(actividad.userId) ?? [];
        lista.push(actividad);
        porUsuario.set(actividad.userId, lista);
      }

      for (const [userId, lista] of porUsuario) {
        await this.notificationsService.sendOverdueReminderNotification(
          userId,
          lista.length,
        );

        // Marcar reminder24hSent para no volver a notificar
        await this.activityRepo.update(
          { id: In(lista.map((a) => a.id)) },
          { reminder24hSent: true },
        );
      }
    } catch (error) {
      this.logger.error('Error en cron de recordatorio de atrasadas', error);
    }
  }
}
