import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
} from 'class-validator';

export class UpdateNotificationConfigDto {
  @ApiPropertyOptional({ example: true })
  @IsBoolean({ message: 'globalEnabled debe ser un booleano' })
  @IsOptional()
  globalEnabled?: boolean;

  @ApiPropertyOptional({ example: true })
  @IsBoolean({ message: 'notifyUpcoming debe ser un booleano' })
  @IsOptional()
  notifyUpcoming?: boolean;

  @ApiPropertyOptional({ example: true })
  @IsBoolean({ message: 'notifyOverdue debe ser un booleano' })
  @IsOptional()
  notifyOverdue?: boolean;

  @ApiPropertyOptional({ example: 15, minimum: 1, maximum: 120 })
  @IsInt({ message: 'anticipationMinutes debe ser un entero' })
  @Min(1, { message: 'Mínimo 1 minuto de anticipación' })
  @Max(120, { message: 'Máximo 120 minutos de anticipación' })
  @IsOptional()
  anticipationMinutes?: number;

  @ApiPropertyOptional({ example: '22:00' })
  @IsString()
  @Matches(/^\d{2}:\d{2}$/, {
    message: 'silenceStart debe tener formato HH:mm',
  })
  @IsOptional()
  silenceStart?: string | null;

  @ApiPropertyOptional({ example: '07:00' })
  @IsString()
  @Matches(/^\d{2}:\d{2}$/, { message: 'silenceEnd debe tener formato HH:mm' })
  @IsOptional()
  silenceEnd?: string | null;
}
