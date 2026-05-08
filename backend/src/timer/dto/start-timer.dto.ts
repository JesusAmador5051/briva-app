import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class StartTimerDto {
  @ApiProperty({ description: 'ID de la actividad a cronometrar' })
  @IsUUID('4', { message: 'El id de la actividad debe ser un UUID válido' })
  activityId!: string;
}
