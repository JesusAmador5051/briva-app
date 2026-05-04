import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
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
import { ActivitiesService } from './activities.service';
import { CreateActivityDto } from './dto/create-activity.dto';
import { QueryActivityDto } from './dto/query-activity.dto';
import { UpdateActivityDto } from './dto/update-activity.dto';

@ApiTags('Actividades')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('actividades')
export class ActivitiesController {
  constructor(private readonly activitiesService: ActivitiesService) {}

  // POST /actividades
  // routineMode se toma del usuario, no del body
  @Post()
  @ApiOperation({ summary: 'Crear actividad' })
  @ApiResponse({ status: 201, description: 'Actividad creada' })
  @ApiResponse({
    status: 409,
    description: 'Conflicto de horario con otra actividad existente',
  })
  create(@CurrentUser('sub') userId: string, @Body() dto: CreateActivityDto) {
    return this.activitiesService.create(userId, dto);
  }

  // GET /actividades
  // Lista por día (default hoy), rango o filtros opcionales
  @Get()
  @ApiOperation({ summary: 'Listar actividades' })
  findAll(
    @CurrentUser('sub') userId: string,
    @Query() query: QueryActivityDto,
  ) {
    return this.activitiesService.findAll(userId, query);
  }

  // GET /actividades/:id
  @Get(':id')
  @ApiOperation({ summary: 'Obtener actividad por ID' })
  @ApiResponse({ status: 404, description: 'Actividad no encontrada' })
  findOne(
    @CurrentUser('sub') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.activitiesService.findOne(userId, id);
  }

  // PATCH /actividades/:id
  // Si status es completed, no se puede editar
  @Patch(':id')
  @ApiOperation({ summary: 'Editar actividad' })
  @ApiResponse({
    status: 403,
    description: 'No se puede editar una actividad completada',
  })
  @ApiResponse({
    status: 409,
    description: 'Conflicto de horario con otra actividad existente',
  })
  update(
    @CurrentUser('sub') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateActivityDto,
  ) {
    return this.activitiesService.update(userId, id, dto);
  }

  // DELETE /actividades/:id
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar actividad' })
  @ApiResponse({ status: 204, description: 'Actividad eliminada' })
  remove(
    @CurrentUser('sub') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.activitiesService.remove(userId, id);
  }
}
