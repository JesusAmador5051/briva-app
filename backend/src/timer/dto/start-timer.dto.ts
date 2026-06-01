import { IsOptional, IsEnum, IsUUID } from 'class-validator';
import { TimerType } from 'src/activities/entities/activity.entity';

export class StartTimerDto {
  @IsUUID()
  activityId!: string;

  @IsOptional()
  @IsEnum(TimerType)
  timerType?: TimerType;
}
