import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsUUID } from 'class-validator';

export class VerifyPhotoDto {
  @ApiProperty({ description: 'ID de la actividad a verificar' })
  @IsUUID()
  @IsNotEmpty({ message: 'El ID de la actividad es requerido' })
  activityId!: string;

  @ApiProperty({ description: 'Imagen en base64' })
  @IsString()
  @IsNotEmpty({ message: 'La imagen es requerida' })
  imageBase64!: string;

  @ApiProperty({
    description: 'Tipo MIME de la imagen',
    example: 'image/jpeg',
  })
  @IsString()
  @IsNotEmpty({ message: 'El tipo de imagen es requerido' })
  mimeType!: string;
}
