import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt.guards';
import { User } from '../users/entities/user.entity';
import { PauseTimerDto } from './dto/pause-timer.dto';
import { StartTimerDto } from './dto/start-timer.dto';
import { TimerService } from './timer.service';

@ApiTags('Temporizador')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('temporizador')
export class TimerController {
  constructor(private readonly timerService: TimerService) {}

  @Post('iniciar')
  @ApiOperation({ summary: 'Inicia una nueva sesión de temporizador' })
  @ApiResponse({ status: 201, description: 'Sesión creada exitosamente' })
  @ApiResponse({
    status: 400,
    description: 'La actividad no tiene temporizador configurado',
  })
  @ApiResponse({ status: 404, description: 'Actividad no encontrada' })
  @ApiResponse({
    status: 409,
    description: 'Ya existe una sesión activa para esta actividad',
  })
  start(@CurrentUser() user: User, @Body() dto: StartTimerDto) {
    return this.timerService.start(user, dto);
  }

  @Put(':id/pausar')
  @ApiOperation({ summary: 'Pausa la sesión de temporizador' })
  @ApiResponse({ status: 200, description: 'Sesión pausada exitosamente' })
  @ApiResponse({
    status: 400,
    description: 'El temporizador no está en ejecución',
  })
  @ApiResponse({ status: 404, description: 'Sesión no encontrada' })
  pause(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: PauseTimerDto,
  ) {
    return this.timerService.pause(user, id, dto);
  }

  @Put(':id/reanudar')
  @ApiOperation({ summary: 'Reanuda una sesión pausada' })
  @ApiResponse({ status: 200, description: 'Sesión reanudada exitosamente' })
  @ApiResponse({ status: 400, description: 'El temporizador no está pausado' })
  @ApiResponse({ status: 404, description: 'Sesión no encontrada' })
  resume(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.timerService.resume(user, id);
  }

  @Put(':id/finalizar')
  @ApiOperation({
    summary: 'Finaliza la sesión y registra el tiempo trabajado',
  })
  @ApiResponse({
    status: 200,
    description: 'Sesión finalizada y timeWorked actualizado',
  })
  @ApiResponse({
    status: 400,
    description: 'El temporizador ya fue finalizado',
  })
  @ApiResponse({ status: 404, description: 'Sesión no encontrada' })
  finish(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.timerService.finish(user, id);
  }

  @Get(':activityId/estado')
  @ApiOperation({
    summary: 'Obtiene el estado actual del temporizador de una actividad',
  })
  @ApiResponse({ status: 200, description: 'Estado de la sesión' })
  @ApiResponse({
    status: 404,
    description: 'No hay sesión para esta actividad',
  })
  getState(
    @CurrentUser() user: User,
    @Param('activityId', ParseUUIDPipe) activityId: string,
  ) {
    return this.timerService.getState(user, activityId);
  }

  @Put(':id/siguiente')
  @ApiOperation({
    summary: 'Avanza a la siguiente fase del Pomodoro (Trabajo/Descanso)',
  })
  @ApiResponse({ status: 200, description: 'Fase avanzada exitosamente' })
  @ApiResponse({
    status: 400,
    description: 'La sesión no es de tipo Pomodoro o no está activa',
  })
  @ApiResponse({ status: 404, description: 'Sesión no encontrada' })
  nextPhase(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.timerService.nextPhase(user, id);
  }
}
