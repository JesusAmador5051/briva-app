import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { User } from './users/entities/user.entity';
import { ActivitiesModule } from './activities/activities.module';
import { Activity } from './activities/entities/activity.entity';
import { AppConfigModule } from './config/config.module';
import { BlockedApp } from './config/entities/blocked-app.entity';
import { TimerModule } from './timer/timer.module';
import { TimerSession } from './timer/entities/timer-session.entity';
import { VerificationModule } from './verification/verification.module';
import { VerificationAttempt } from './verification/entities/verification-attempt.entity';
import { GamificationModule } from './gamification/gamification.module';
import { NotificationConfig } from './config/entities/notification-config.entity';
import { ScheduleModule } from '@nestjs/schedule';
import { NotificationsModule } from './notifications/notifications.module';
import { DeviceToken } from './notifications/entities/device-token.entity';
import { GoogleCalendarModule } from './google-calendar/google-calendar.module';
import { GoogleCalendarToken } from './google-calendar/entities/google-calendar-token.entity';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),

    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        url: configService.getOrThrow<string>('DATABASE_URL'),
        entities: [
          User,
          Activity,
          BlockedApp,
          TimerSession,
          VerificationAttempt,
          NotificationConfig,
          DeviceToken,
          GoogleCalendarToken,
        ],
        // synchronize: true solo en desarrollo (en producción usar migraciones)
        synchronize: configService.get('NODE_ENV') !== 'production',
        ssl: {
          rejectUnauthorized: false,
        },
        logging: configService.get('NODE_ENV') === 'development',
      }),
    }),

    AuthModule,
    ActivitiesModule,
    AppConfigModule,
    TimerModule,
    VerificationModule,
    GamificationModule,

    ScheduleModule.forRoot(),
    NotificationsModule,
    GoogleCalendarModule,
  ],
})
export class AppModule {}
