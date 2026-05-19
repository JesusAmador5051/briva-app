import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { NotificationsService } from './notifications.service';

@Injectable()
export class NotificationsCron {
  private readonly logger = new Logger(NotificationsCron.name);

  constructor(private readonly notificationsService: NotificationsService) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async handleUpcomingReminders(): Promise<void> {
    this.logger.debug('Cron: verificando actividades próximas');
    await this.notificationsService.sendUpcomingReminders();
  }

  @Cron(CronExpression.EVERY_MINUTE)
  async handleOverdueAlerts(): Promise<void> {
    this.logger.debug('Cron: verificando actividades atrasadas');
    await this.notificationsService.sendOverdueAlerts();
  }
}
