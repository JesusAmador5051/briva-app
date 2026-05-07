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
import { User } from '../users/entities/user.entity';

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
  create(@CurrentUser() user: User, @Body() dto: CreateActivityDto) {
    return this.activitiesService.create(user.id, dto);
  }

  // GET /actividades
  // Lista por día (default hoy), rango o filtros opcionales
  @Get()
  @ApiOperation({ summary: 'Listar actividades' })
  findAll(@CurrentUser() user: User, @Query() query: QueryActivityDto) {
    return this.activitiesService.findAll(user.id, query);
  }

  // GET /actividades/:id
  @Get(':id')
  @ApiOperation({ summary: 'Obtener actividad por ID' })
  @ApiResponse({ status: 404, description: 'Actividad no encontrada' })
  findOne(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.activitiesService.findOne(user.id, id);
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
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateActivityDto,
  ) {
    return this.activitiesService.update(user.id, id, dto);
  }

  // DELETE /actividades/:id
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar actividad' })
  @ApiResponse({ status: 204, description: 'Actividad eliminada' })
  remove(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.activitiesService.remove(user.id, id);
  }
}
