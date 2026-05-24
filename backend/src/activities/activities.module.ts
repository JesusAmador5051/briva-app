import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersModule } from '../users/users.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { ActivitiesController } from './activities.controller';
import { ActivitiesService } from './activities.service';
import { ReschedulingService } from './rescheduling.service';
import { ActivitiesCron } from './activities.cron';
import { Activity } from './entities/activity.entity';
import { User } from '../users/entities/user.entity';
import { GoogleCalendarModule } from '../google-calendar/google-calendar.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Activity, User]),
    UsersModule,
    NotificationsModule,
    GoogleCalendarModule,
  ],
  controllers: [ActivitiesController],
  providers: [ActivitiesService, ReschedulingService, ActivitiesCron],
  exports: [ActivitiesService],
})
export class ActivitiesModule {}
