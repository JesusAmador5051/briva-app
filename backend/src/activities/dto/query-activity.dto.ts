import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsOptional } from 'class-validator';
import { ActivityStatus, Priority } from '../entities/activity.entity';

export class QueryActivityDto {
  // Escoger día exacto, ignora from/to
  @ApiPropertyOptional({ example: '2026-05-03' })
  @IsOptional()
  @IsDateString({}, { message: 'date debe ser una fecha válida (YYYY-MM-DD)' })
  date?: string;

  @ApiPropertyOptional({ example: '2026-05-01' })
  @IsOptional()
  @IsDateString({}, { message: 'from debe ser una fecha válida (YYYY-MM-DD)' })
  from?: string;

  @ApiPropertyOptional({ example: '2026-05-07' })
  @IsOptional()
  @IsDateString({}, { message: 'to debe ser una fecha válida (YYYY-MM-DD)' })
  to?: string;

  @ApiPropertyOptional({ enum: ActivityStatus })
  @IsOptional()
  @IsEnum(ActivityStatus, { message: 'status inválido' })
  status?: ActivityStatus;

  @ApiPropertyOptional({ enum: Priority })
  @IsOptional()
  @IsEnum(Priority, { message: 'priority inválido' })
  priority?: Priority;
}
