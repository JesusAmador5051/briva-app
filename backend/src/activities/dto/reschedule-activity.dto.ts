import { ApiProperty } from '@nestjs/swagger';
import { IsDateString } from 'class-validator';

export class RescheduleActivityDto {
  @ApiProperty({
    description: 'Nueva fecha y hora de inicio en formato ISO 8601',
    example: '2026-05-25T10:00:00.000Z',
  })
  @IsDateString({}, { message: 'La fecha debe ser un string ISO 8601 valido' })
  newDatetime!: string;
}
