import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Repository,
  MoreThanOrEqual,
  LessThan,
  And,
  In,
  IsNull,
} from 'typeorm';
import { DeviceToken } from './entities/device-token.entity';
import { NotificationConfig } from '../config/entities/notification-config.entity';
import {
  Activity,
  ActivityStatus,
} from '../activities/entities/activity.entity';
import { RegisterTokenDto } from './dto/register-token.dto';
import { DeleteTokenDto } from './dto/delete-token.dto';

// Payload que Expo Push API espera por cada mensaje
interface ExpoPushMessage {
  to: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
}

// Respuesta por ticket de Expo
interface ExpoTicket {
  status: 'ok' | 'error';
  id?: string;
  message?: string;
  details?: { error?: string };
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  private readonly EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
  private readonly EXPO_BATCH_SIZE = 100;

  constructor(
    @InjectRepository(DeviceToken)
    private readonly deviceTokenRepo: Repository<DeviceToken>,

    @InjectRepository(NotificationConfig)
    private readonly notificationConfigRepo: Repository<NotificationConfig>,

    @InjectRepository(Activity)
    private readonly activityRepo: Repository<Activity>,
  ) {}

  // GESTIÓN DE TOKENS

  async registerToken(userId: string, dto: RegisterTokenDto): Promise<void> {
    // Eliminar tokens anteriores del mismo usuario y plataforma
    await this.deviceTokenRepo.delete({ token: dto.token });

    await this.deviceTokenRepo.delete({ userId, platform: dto.platform });

    await this.deviceTokenRepo.save({
      userId,
      token: dto.token,
      platform: dto.platform,
    });
  }

  async removeToken(userId: string, dto: DeleteTokenDto): Promise<void> {
    await this.deviceTokenRepo.delete({ userId, token: dto.token });
  }

  // LÓGICA DE NEGOCIO (llamable desde cron o futuro worker)

  async sendUpcomingReminders(): Promise<void> {
    const configs = await this.notificationConfigRepo.find({
      where: { globalEnabled: true, notifyUpcoming: true },
    });

    if (configs.length === 0) return;

    const now = new Date();
    now.setSeconds(0, 0);

    for (const config of configs) {
      const windowStart = new Date(
        now.getTime() + config.anticipationMinutes * 60 * 1000,
      );
      const windowEnd = new Date(windowStart.getTime() + 60 * 1000);

      const activities = await this.activityRepo.find({
        where: {
          userId: config.userId,
          status: ActivityStatus.PENDING,
          startDatetime: And(MoreThanOrEqual(windowStart), LessThan(windowEnd)),
          notifiedAt: IsNull(), // solo actividades que aún no fueron notificadas
        },
      });

      for (const activity of activities) {
        if (this.isInSilenceWindow(config, now)) continue;

        await this.dispatch(config.userId, {
          title: 'Actividad próxima',
          body: `"${activity.title}" comienza en ${config.anticipationMinutes} minutos`,
          data: { activityId: activity.id, type: 'upcoming' },
        });

        // Marcar como notificada para que el cron no la vuelva a agarrar
        await this.activityRepo.update(activity.id, { notifiedAt: new Date() });
      }
    }
  }

  async sendOverdueAlerts(): Promise<void> {
    const configs = await this.notificationConfigRepo.find({
      where: { globalEnabled: true, notifyOverdue: true },
    });

    if (configs.length === 0) return;

    const now = new Date();
    now.setSeconds(0, 0);

    for (const config of configs) {
      if (this.isInSilenceWindow(config, now)) continue;

      // Actividades que ya se pasaron de tiempo y NO han sido notificadas
      const activities = await this.activityRepo
        .createQueryBuilder('activity')
        .where('activity.userId = :userId', { userId: config.userId })
        .andWhere('activity.status = :status', {
          status: ActivityStatus.PENDING,
        })
        // Verificamos si ya pasó la hora límite
        .andWhere(
          `activity.startDatetime + (activity.estimatedDuration * interval '1 minute') <= :now`,
          { now },
        )
        // Que no se haya notificado el atraso
        .andWhere('activity.overdueNotifiedAt IS NULL')
        .getMany();

      for (const activity of activities) {
        await this.dispatch(config.userId, {
          title: 'Actividad atrasada',
          body: `"${activity.title}" ya debería haber acabado`,
          data: { activityId: activity.id, type: 'overdue' },
        });

        // Marcar el atraso como notificado para ignorarla en el próximo minuto
        await this.activityRepo.update(activity.id, {
          overdueNotifiedAt: new Date(),
        });
      }
    }
  }

  // Notifica al usuario el resultado de la reorganizacion automatica
  async sendReschedulingNotification(
    userId: string,
    result: { rescheduled: number; markedOverdue: number },
  ): Promise<void> {
    const partes: string[] = [];
    if (result.rescheduled > 0) {
      partes.push(
        `${result.rescheduled} actividad${result.rescheduled > 1 ? 'es ajustadas' : ' ajustada'}`,
      );
    }
    if (result.markedOverdue > 0) {
      partes.push(
        `${result.markedOverdue} marcada${result.markedOverdue > 1 ? 's' : ''} como atrasada${result.markedOverdue > 1 ? 's' : ''}`,
      );
    }

    await this.dispatch(userId, {
      title: 'Agenda reorganizada',
      body: partes.join(', '),
      data: { type: 'rescheduling' },
    });
  }

  // Recordatorio de actividades atrasadas sin gestion despues de 24 horas
  async sendOverdueReminderNotification(
    userId: string,
    count: number,
  ): Promise<void> {
    await this.dispatch(userId, {
      title: 'Actividades pendientes de decision',
      body: `Tienes ${count} actividad${count > 1 ? 'es atrasadas' : ' atrasada'} sin gestionar. Revisa tu agenda.`,
      data: { type: 'overdue_reminder', count },
    });
  }

  async sendSyncErrorNotification(
    userId: string,
    activityTitle: string,
  ): Promise<void> {
    await this.dispatch(userId, {
      title: 'Error de sincronización',
      body: `No se pudo sincronizar "${activityTitle}" con Google Calendar`,
      data: { type: 'gc_sync_error' },
    });
  }

  // INFRAESTRUCTURA PRIVADA

  // Revisa horario de silencio y notifica a todos los dispositivos del usuario
  private async dispatch(
    userId: string,
    payload: { title: string; body: string; data?: Record<string, unknown> },
  ): Promise<void> {
    const tokens = await this.deviceTokenRepo.find({ where: { userId } });
    if (tokens.length === 0) return;

    const messages: ExpoPushMessage[] = tokens.map((t) => ({
      to: t.token,
      title: payload.title,
      body: payload.body,
      data: payload.data,
    }));

    await this.sendExpoPush(messages);
  }

  // Envía en grupos de 100 (límite de la API de Expo)
  private async sendExpoPush(messages: ExpoPushMessage[]): Promise<void> {
    for (let i = 0; i < messages.length; i += this.EXPO_BATCH_SIZE) {
      const batch = messages.slice(i, i + this.EXPO_BATCH_SIZE);

      try {
        const response = await fetch(this.EXPO_PUSH_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(batch),
        });

        if (!response.ok) {
          const errorText = await response.text();
          this.logger.error(
            `Error HTTP ${response.status} de Expo: ${errorText}`,
          );
          continue;
        }

        const result = (await response.json()) as { data: ExpoTicket[] };

        // Limpiar tokens inválidos reportados por Expo
        const invalidTokens: string[] = [];
        result.data.forEach((ticket, index) => {
          if (
            ticket.status === 'error' &&
            ticket.details?.error === 'DeviceNotRegistered'
          ) {
            invalidTokens.push(batch[index].to);
          }
        });

        if (invalidTokens.length > 0) {
          await this.deviceTokenRepo.delete({ token: In(invalidTokens) });
          this.logger.warn(
            `Tokens inválidos eliminados: ${invalidTokens.join(', ')}`,
          );
        }
      } catch (error) {
        // Si Expo falla, solo guarda el error pero no detiene el proceso
        this.logger.error('Error al enviar notificaciones push a Expo', error);
      }
    }
  }

  // Valida si la hora actual está dentro del horario de silencio (aun si cambia de día)
  private isInSilenceWindow(config: NotificationConfig, now: Date): boolean {
    if (!config.silenceStart || !config.silenceEnd) return false;

    const [startH, startM] = config.silenceStart.split(':').map(Number);
    const [endH, endM] = config.silenceEnd.split(':').map(Number);

    const currentMinutes = now.getUTCHours() * 60 + now.getUTCMinutes();
    const startMinutes = startH * 60 + startM;
    const endMinutes = endH * 60 + endM;

    // El inicio y fin ocurren el mismo día
    if (startMinutes <= endMinutes) {
      return currentMinutes >= startMinutes && currentMinutes < endMinutes;
    }

    // Si empieza en la noche y termina en la mañana, verifica ambos lados de la medianoche
    return currentMinutes >= startMinutes || currentMinutes < endMinutes;
  }
}
