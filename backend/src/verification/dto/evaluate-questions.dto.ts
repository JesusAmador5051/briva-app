import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsNotEmpty, IsString, IsUUID } from 'class-validator';

export class EvaluateQuestionsDto {
  @ApiProperty({ description: 'ID de la actividad a verificar' })
  @IsUUID()
  @IsNotEmpty({ message: 'El ID de la actividad es requerido' })
  activityId!: string;

  @ApiProperty({
    description: 'Respuestas del usuario en el mismo orden que las preguntas',
    type: [String],
  })
  @IsArray({ message: 'Las respuestas deben ser un arreglo' })
  @IsString({ each: true, message: 'Cada respuesta debe ser texto' })
  @IsNotEmpty({ message: 'Las respuestas son requeridas' })
  answers!: string[];
}
