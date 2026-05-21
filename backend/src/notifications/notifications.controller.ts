import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt.guards';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';
import { NotificationsService } from './notifications.service';
import { RegisterTokenDto } from './dto/register-token.dto';
import { DeleteTokenDto } from './dto/delete-token.dto';

@ApiTags('notificaciones')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('notificaciones')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Post('token')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Registrar o actualizar el token de dispositivo' })
  @ApiResponse({ status: 204, description: 'Token registrado correctamente' })
  async registerToken(
    @CurrentUser() user: User,
    @Body() dto: RegisterTokenDto,
  ): Promise<void> {
    await this.notificationsService.registerToken(user.id, dto);
  }

  @Delete('token')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar token de dispositivo al cerrar sesión' })
  @ApiResponse({ status: 204, description: 'Token eliminado correctamente' })
  async removeToken(
    @CurrentUser() user: User,
    @Body() dto: DeleteTokenDto,
  ): Promise<void> {
    await this.notificationsService.removeToken(user.id, dto);
  }
}
