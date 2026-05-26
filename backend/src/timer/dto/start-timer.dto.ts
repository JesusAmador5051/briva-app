import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsEnum, IsUUID } from 'class-validator';
import { TimerType } from 'src/activities/entities/activity.entity';

export class StartTimerDto {
  //@ApiProperty({ description: 'ID de la actividad a cronometrar' })
  @IsUUID()
  activityId!: string;

  @IsOptional()
  @IsEnum(TimerType)
  timerType?: TimerType;
}
