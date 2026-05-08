import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsUUID } from 'class-validator';

export class ManualUnlockDto {
  @ApiProperty({ description: 'ID de la actividad a desbloquear manualmente' })
  @IsUUID()
  @IsNotEmpty({ message: 'El ID de la actividad es requerido' })
  activityId!: string;
}
