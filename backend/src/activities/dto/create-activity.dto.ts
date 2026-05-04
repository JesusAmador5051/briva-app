import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
  IsBoolean,
} from 'class-validator';
import {
  Category,
  Priority,
  TimerType,
  VerificationMethod,
} from '../entities/activity.entity';

export class CreateActivityDto {
  @ApiProperty({ example: 'Estudiar parcial de cálculo' })
  @IsString({ message: 'El título debe ser texto' })
  @IsNotEmpty({ message: 'El título es obligatorio' })
  title!: string;

  @ApiPropertyOptional({ example: 'Repasar capítulos 3 y 4' })
  @IsOptional()
  @IsString({ message: 'La descripción debe ser texto' })
  description?: string;

  @ApiProperty({ example: '2026-05-03T10:00:00.000Z' })
  @IsDateString({}, { message: 'La fecha de inicio debe ser una fecha válida' })
  @IsNotEmpty({ message: 'La fecha de inicio es obligatoria' })
  startDatetime!: string;

  @ApiProperty({ example: 90, description: 'Duración estimada en minutos' })
  @IsInt({ message: 'La duración debe ser un número entero' })
  @Min(1, { message: 'La duración mínima es 1 minuto' })
  @Max(1440, { message: 'La duración máxima es 1440 minutos (24 horas)' })
  estimatedDuration!: number;

  @ApiPropertyOptional({ enum: Priority, default: Priority.MEDIUM })
  @IsOptional()
  @IsEnum(Priority, { message: 'La prioridad debe ser high, medium o low' })
  priority?: Priority;

  @ApiProperty({ enum: Category })
  @IsEnum(Category, {
    message:
      'La categoría debe ser academic, health, habits, work, productivity u other',
  })
  category!: Category;

  @ApiPropertyOptional({
    enum: VerificationMethod,
    default: VerificationMethod.NONE,
  })
  @IsOptional()
  @IsEnum(VerificationMethod, {
    message: 'El método de verificación debe ser none, photo, questions o both',
  })
  verificationMethod?: VerificationMethod;

  @ApiPropertyOptional({ enum: TimerType, default: TimerType.NONE })
  @IsOptional()
  @IsEnum(TimerType, {
    message: 'El tipo de temporizador debe ser simple, pomodoro o none',
  })
  timerType?: TimerType;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  blockedAppsEnabled?: boolean;

  @ApiPropertyOptional({
    description:
      'Config Pomodoro específica, si es null, el temporizador usa la default del usuario',
    example: {
      workMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      cyclesBeforeLongBreak: 4,
    },
  })
  @IsOptional()
  pomodoroConfig?: {
    workMinutes: number;
    shortBreakMinutes: number;
    longBreakMinutes: number;
    cyclesBeforeLongBreak: number;
  };

  @ApiPropertyOptional({
    default: false,
    description: 'Forzar creación ignorando conflicto de horario',
  })
  @IsOptional()
  @IsBoolean({ message: 'forceCreate debe ser un booleano' })
  forceCreate?: boolean;
}
