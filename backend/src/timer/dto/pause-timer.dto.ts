import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsInt, IsOptional, Min } from 'class-validator';
import { PomodoroPhase } from '../entities/timer-session.entity';

export class PauseTimerDto {
  @ApiPropertyOptional({
    enum: PomodoroPhase,
    description: 'Fase actual del Pomodoro',
  })
  @IsOptional()
  @IsEnum(PomodoroPhase, {
    message: 'La fase debe ser work, short_break o long_break',
  })
  currentPhase?: PomodoroPhase;

  @ApiPropertyOptional({ description: 'Ciclo actual del Pomodoro' })
  @IsOptional()
  @IsInt({ message: 'El ciclo actual debe ser un número entero' })
  @Min(1, { message: 'El ciclo actual debe ser al menos 1' })
  currentCycle?: number;

  @ApiPropertyOptional({ description: 'Ciclos de trabajo completados' })
  @IsOptional()
  @IsInt({ message: 'Los ciclos completados deben ser un número entero' })
  @Min(0, { message: 'Los ciclos completados no pueden ser negativos' })
  completedCycles?: number;
}
