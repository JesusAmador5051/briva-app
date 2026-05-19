import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DeviceToken } from './entities/device-token.entity';
import { NotificationConfig } from '../config/entities/notification-config.entity';
import { Activity } from '../activities/entities/activity.entity';
import { NotificationsService } from './notifications.service';
import { NotificationsController } from './notifications.controller';
import { NotificationsCron } from './notifications.cron';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      DeviceToken,
      NotificationConfig,
      Activity, // para las queries de los cron jobs
    ]),
  ],
  controllers: [NotificationsController],
  providers: [NotificationsService, NotificationsCron],
  exports: [NotificationsService],
})
export class NotificationsModule {}
