import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Activity } from '../activities/entities/activity.entity';
import { TimerSession } from './entities/timer-session.entity';
import { TimerController } from './timer.controller';
import { TimerService } from './timer.service';

@Module({
  imports: [TypeOrmModule.forFeature([TimerSession, Activity])],
  controllers: [TimerController],
  providers: [TimerService],
})
export class TimerModule {}
