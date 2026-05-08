import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsUUID } from 'class-validator';

export class GenerateQuestionsDto {
  @ApiProperty({ description: 'ID de la actividad a verificar' })
  @IsUUID()
  @IsNotEmpty({ message: 'El ID de la actividad es requerido' })
  activityId!: string;
}
