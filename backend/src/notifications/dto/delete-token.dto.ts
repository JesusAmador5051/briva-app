// src/notifications/dto/delete-token.dto.ts
import { ApiProperty } from '@nestjs/swagger';
import { IsString, NotContains } from 'class-validator';

export class DeleteTokenDto {
  @ApiProperty({ example: 'ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]' })
  @IsString({ message: 'El token debe ser una cadena de texto' })
  @NotContains(' ', { message: 'El token no debe contener espacios' })
  token!: string;
}
