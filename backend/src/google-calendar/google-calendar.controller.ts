import {
  Controller,
  Post,
  Delete,
  Get,
  Param,
  Body,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt.guards';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';
import { GoogleCalendarService } from './google-calendar.service';
import { ConnectGoogleDto } from './dto/connect-google.dto';

@ApiTags('Google Calendar')
@UseGuards(JwtAuthGuard)
@Controller('google-calendar')
export class GoogleCalendarController {
  constructor(private readonly googleCalendarService: GoogleCalendarService) {}

  @Post('connect')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Vincula cuenta de Google Calendar mediante OAuth' })
  @ApiResponse({ status: 200, description: 'Cuenta vinculada correctamente' })
  async connect(
    @CurrentUser() user: User,
    @Body() dto: ConnectGoogleDto,
  ): Promise<{ message: string }> {
    await this.googleCalendarService.connect(user.id, dto.code);
    return { message: 'Cuenta de Google Calendar vinculada correctamente' };
  }

  @Delete('disconnect')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Desvincula cuenta de Google Calendar' })
  @ApiResponse({
    status: 200,
    description: 'Cuenta desvinculada correctamente',
  })
  async disconnect(@CurrentUser() user: User): Promise<{ message: string }> {
    await this.googleCalendarService.disconnect(user.id);
    return { message: 'Cuenta de Google Calendar desvinculada correctamente' };
  }

  @Get('status')
  @ApiOperation({
    summary: 'Estado actual de la sincronización con Google Calendar',
  })
  @ApiResponse({ status: 200, description: 'Estado de sincronización' })
  async getStatus(@CurrentUser() user: User) {
    return this.googleCalendarService.getStatus(user.id);
  }

  @Post('retry/:activityId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Reintenta manualmente la sincronización de una actividad fallida',
  })
  @ApiResponse({ status: 200, description: 'Reintento iniciado' })
  async retrySync(
    @CurrentUser() user: User,
    @Param('activityId') activityId: string,
  ): Promise<{ message: string }> {
    await this.googleCalendarService.retrySync(user.id, activityId);
    return { message: 'Reintento de sincronización iniciado' };
  }
}
