import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsString,
  ValidateNested,
} from 'class-validator';
import type { AppPriorityLevel } from '../entities/blocked-app.entity';

export class BlockedAppItemDto {
  @ApiProperty({ example: 'com.instagram.android' })
  @IsString({ message: 'El paquete de la app debe ser una cadena de texto' })
  @IsNotEmpty({ message: 'El paquete de la app es requerido' })
  appPackage!: string;

  @ApiProperty({ enum: ['low', 'medium', 'high'] })
  @IsEnum(['low', 'medium', 'high'], {
    message: 'El nivel de prioridad debe ser low, medium o high',
  })
  priorityLevel!: AppPriorityLevel;
}

export class UpdateBlockedAppsDto {
  @ApiProperty({ type: [BlockedAppItemDto] })
  @IsArray({ message: 'apps debe ser un arreglo' })
  @ArrayNotEmpty({ message: 'El arreglo de apps no puede estar vacío' })
  @ValidateNested({ each: true })
  @Type(() => BlockedAppItemDto)
  apps!: BlockedAppItemDto[];
}

// Limpiar todas las apps bloqueadas
export class ClearBlockedAppsDto {
  @ApiProperty({ type: [BlockedAppItemDto], default: [] })
  @IsArray({ message: 'apps debe ser un arreglo' })
  @ValidateNested({ each: true })
  @Type(() => BlockedAppItemDto)
  apps!: BlockedAppItemDto[];
}
