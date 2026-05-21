import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Min } from 'class-validator';
import { XpBreakdown } from '../../verification/entities/verification-attempt.entity';

export class GamificationSummaryDto {
  @ApiProperty({ example: 340 })
  xp!: number;

  @ApiProperty({ example: 5 })
  currentStreak!: number;

  @ApiProperty({ example: true })
  rewardsEnabled!: boolean;
}

export class XpBreakdownDto {
  @ApiProperty({ example: 50 })
  verification!: number;

  @ApiProperty({ example: 30 })
  questions!: number;

  @ApiProperty({ example: 20 })
  pomodoro!: number;

  @ApiProperty({ example: 100 })
  total!: number;
}

export class HistoryEntryDto {
  @ApiProperty({ example: 'uuid-actividad' })
  activityId!: string;

  @ApiProperty({ example: 'Estudiar Cálculo' })
  title!: string;

  @ApiProperty({ example: '2026-05-17T22:00:00.000Z' })
  completedAt!: Date;

  @ApiProperty({ example: 100 })
  xpEarned!: number;

  @ApiPropertyOptional({ type: XpBreakdownDto, nullable: true })
  xpBreakdown!: XpBreakdown | null;
}

export class HistoryResponseDto {
  @ApiProperty({ type: [HistoryEntryDto] })
  data!: HistoryEntryDto[];

  @ApiProperty({ example: 42 })
  total!: number;

  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 10 })
  limit!: number;
}

export class HistoryQueryDto {
  @ApiPropertyOptional({ example: 1, minimum: 1 })
  @Type(() => Number)
  @IsInt({ message: 'La página debe ser un entero' })
  @Min(1, { message: 'La página mínima es 1' })
  @IsOptional()
  page?: number;

  @ApiPropertyOptional({ example: 10, minimum: 1 })
  @Type(() => Number)
  @IsInt({ message: 'El límite debe ser un entero' })
  @Min(1, { message: 'El límite mínimo es 1' })
  @IsOptional()
  limit?: number;
}
