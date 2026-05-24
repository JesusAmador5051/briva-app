import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty } from 'class-validator';

export class ConnectGoogleDto {
  @ApiProperty({ description: 'Código de autorización de Google OAuth' })
  @IsString()
  @IsNotEmpty({ message: 'El código de autorización es requerido' })
  code!: string;
}
