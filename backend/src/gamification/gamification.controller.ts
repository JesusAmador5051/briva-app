import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt.guards';
import { User } from '../users/entities/user.entity';
import {
  GamificationSummaryDto,
  HistoryQueryDto,
  HistoryResponseDto,
} from './dto/gamification.dto';
import { GamificationService } from './gamification.service';

@ApiTags('Gamificación')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('gamificacion')
export class GamificationController {
  constructor(private readonly gamificationService: GamificationService) {}

  @Get('xp')
  @ApiOperation({
    summary: 'Obtener XP total, racha actual y estado de recompensas',
  })
  @ApiResponse({ status: 200, type: GamificationSummaryDto })
  getSummary(@CurrentUser() user: User): Promise<GamificationSummaryDto> {
    return this.gamificationService.getSummary(user);
  }

  @Get('historial')
  @ApiOperation({
    summary: 'Historial paginado de actividades completadas con XP',
  })
  @ApiResponse({ status: 200, type: HistoryResponseDto })
  async getHistory(
    @CurrentUser() user: User,
    @Query() query: HistoryQueryDto,
  ): Promise<HistoryResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const { data, total } = await this.gamificationService.getHistory(
      user,
      page,
      limit,
    );

    return { data, total, page, limit };
  }
}
