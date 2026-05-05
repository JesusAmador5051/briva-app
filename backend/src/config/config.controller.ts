import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt.guards';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ConfigService } from './config.service';
import { UpdateConfigDto } from './dto/update-config.dto';
import { UpdateRoutineModeDto } from './dto/update-routine-mode.dto';
import { ClearBlockedAppsDto } from './dto/blocked-app.dto';

@ApiTags('config')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('config')
export class ConfigController {
  constructor(private readonly configService: ConfigService) {}

  // GET /config
  @Get()
  @ApiOperation({ summary: 'Obtener configuración general del usuario' })
  @ApiResponse({
    status: 200,
    description: 'Configuración obtenida correctamente',
  })
  getConfig(@CurrentUser('sub') userId: string) {
    return this.configService.getConfig(userId);
  }

  // PUT /config
  @Put()
  @ApiOperation({ summary: 'Actualizar configuración general del usuario' })
  @ApiResponse({
    status: 200,
    description: 'Configuración actualizada correctamente',
  })
  updateConfig(
    @CurrentUser('sub') userId: string,
    @Body() dto: UpdateConfigDto,
  ) {
    return this.configService.updateConfig(userId, dto);
  }

  // GET /config/modo-rutina
  @Get('modo-rutina')
  @ApiOperation({ summary: 'Obtener el modo de rutina activo' })
  @ApiResponse({
    status: 200,
    description: 'Modo de rutina obtenido correctamente',
  })
  getRoutineMode(@CurrentUser('sub') userId: string) {
    return this.configService.getRoutineMode(userId);
  }

  // PUT /config/modo-rutina
  // Solo actualiza routineMode
  @Put('modo-rutina')
  @ApiOperation({ summary: 'Cambiar el modo de rutina' })
  @ApiResponse({
    status: 200,
    description: 'Modo de rutina actualizado correctamente',
  })
  updateRoutineMode(
    @CurrentUser('sub') userId: string,
    @Body() dto: UpdateRoutineModeDto,
  ) {
    return this.configService.updateRoutineMode(userId, dto);
  }

  // GET /config/bloqueo
  @Get('bloqueo')
  @ApiOperation({ summary: 'Obtener apps bloqueadas configuradas' })
  @ApiResponse({
    status: 200,
    description: 'Lista de apps bloqueadas obtenida correctamente',
  })
  getBlockedApps(@CurrentUser('sub') userId: string) {
    return this.configService.getBlockedApps(userId);
  }

  // PUT /config/bloqueo
  // Reemplaza la lista completa en una transaccion
  @Put('bloqueo')
  @ApiOperation({ summary: 'Reemplazar lista completa de apps bloqueadas' })
  @ApiResponse({
    status: 200,
    description: 'Apps bloqueadas actualizadas correctamente',
  })
  updateBlockedApps(
    @CurrentUser('sub') userId: string,
    @Body() dto: ClearBlockedAppsDto,
  ) {
    return this.configService.updateBlockedApps(userId, dto.apps);
  }
}
