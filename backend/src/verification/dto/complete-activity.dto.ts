import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsUUID } from 'class-validator';

export class CompleteActivityDto {
  @ApiProperty({ description: 'ID de la actividad a completar' })
  @IsUUID()
  @IsNotEmpty({ message: 'El ID de la actividad es requerido' })
  activityId!: string;
}
