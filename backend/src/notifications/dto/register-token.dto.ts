import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsString, NotContains } from 'class-validator';
import { DevicePlatform } from '../entities/device-token.entity';

export class RegisterTokenDto {
  @ApiProperty({ example: 'ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]' })
  @IsString({ message: 'El token debe ser una cadena de texto' })
  @NotContains(' ', { message: 'El token no debe contener espacios' })
  token!: string;

  @ApiProperty({ enum: DevicePlatform })
  @IsEnum(DevicePlatform, {
    message: 'La plataforma debe ser ios o android',
  })
  platform!: DevicePlatform;
}
