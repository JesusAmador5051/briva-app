import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty } from 'class-validator';
import type { RoutineMode } from '../../users/entities/user.entity';

export class UpdateRoutineModeDto {
  @ApiProperty({ enum: ['flexible', 'normal', 'strict'] })
  @IsEnum(['flexible', 'normal', 'strict'], {
    message: 'El modo de rutina debe ser flexible, normal o strict',
  })
  @IsNotEmpty({ message: 'El modo de rutina es requerido' })
  routineMode!: RoutineMode;
}
