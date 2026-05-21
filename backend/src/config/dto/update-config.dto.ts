import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsTimeZone,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import type { RoutineMode } from '../../users/entities/user.entity';
import { UpdateNotificationConfigDto } from './update-notification-config.dto';

class PomodoroDefaultsDto {
  @ApiPropertyOptional({ example: 25, minimum: 1, maximum: 120 })
  @IsInt({ message: 'Los minutos de trabajo deben ser un entero' })
  @Min(1, { message: 'Mínimo 1 minuto de trabajo' })
  @Max(120, { message: 'Máximo 120 minutos de trabajo' })
  @IsOptional()
  workMinutes?: number;

  @ApiPropertyOptional({ example: 5, minimum: 1, maximum: 60 })
  @IsInt({ message: 'Los minutos de descanso corto deben ser un entero' })
  @Min(1, { message: 'Mínimo 1 minuto de descanso corto' })
  @Max(60, { message: 'Máximo 60 minutos de descanso corto' })
  @IsOptional()
  shortBreakMinutes?: number;

  @ApiPropertyOptional({ example: 15, minimum: 1, maximum: 60 })
  @IsInt({ message: 'Los minutos de descanso largo deben ser un entero' })
  @Min(1, { message: 'Mínimo 1 minuto de descanso largo' })
  @Max(60, { message: 'Máximo 60 minutos de descanso largo' })
  @IsOptional()
  longBreakMinutes?: number;

  @ApiPropertyOptional({ example: 4, minimum: 1, maximum: 10 })
  @IsInt({ message: 'Los ciclos deben ser un entero' })
  @Min(1, { message: 'Mínimo 1 ciclo' })
  @Max(10, { message: 'Máximo 10 ciclos' })
  @IsOptional()
  cycles?: number;
}

export class UpdateConfigDto {
  @ApiPropertyOptional({ enum: ['flexible', 'normal', 'strict'] })
  @IsEnum(['flexible', 'normal', 'strict'], {
    message: 'El modo de rutina debe ser flexible, normal o strict',
  })
  @IsOptional()
  routineMode?: RoutineMode;

  @ApiPropertyOptional({ example: true })
  @IsBoolean({ message: 'rewardsEnabled debe ser un booleano' })
  @IsOptional()
  rewardsEnabled?: boolean;

  @ApiPropertyOptional({ type: PomodoroDefaultsDto })
  @ValidateNested()
  @Type(() => PomodoroDefaultsDto)
  @IsOptional()
  pomodoroDefaults?: PomodoroDefaultsDto;

  @ApiPropertyOptional({ example: 'America/Tijuana' })
  @IsTimeZone({ message: 'La zona horaria no es válida' })
  @IsOptional()
  timezone?: string;

  @ApiPropertyOptional({ type: UpdateNotificationConfigDto })
  @ValidateNested()
  @Type(() => UpdateNotificationConfigDto)
  @IsOptional()
  notifications?: UpdateNotificationConfigDto;
}
