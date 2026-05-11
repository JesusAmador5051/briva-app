import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt.guards';
import { User } from '../users/entities/user.entity';
import { EvaluateQuestionsDto } from './dto/evaluate-questions.dto';
import { GenerateQuestionsDto } from './dto/generate-questions.dto';
import { ManualUnlockDto } from './dto/manual-unlock.dto';
import { VerifyPhotoDto } from './dto/verify-photo.dto';
import { VerificationService } from './verification.service';

@ApiTags('Verificacion')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('verificacion')
export class VerificationController {
  constructor(private readonly verificationService: VerificationService) {}

  @Post('foto')
  @ApiOperation({ summary: 'Verificar actividad mediante fotografía' })
  @ApiResponse({
    status: 201,
    description: 'Resultado del análisis de la foto',
  })
  @ApiResponse({
    status: 400,
    description: 'Método de verificación no compatible',
  })
  @ApiResponse({ status: 404, description: 'Actividad no encontrada' })
  verifyPhoto(@CurrentUser() user: User, @Body() dto: VerifyPhotoDto) {
    return this.verificationService.verifyPhoto(user, dto);
  }

  @Post('preguntas/generar')
  @ApiOperation({ summary: 'Generar preguntas de verificación con IA' })
  @ApiResponse({
    status: 201,
    description: 'Preguntas generadas correctamente',
  })
  @ApiResponse({
    status: 400,
    description: 'Método de verificación no compatible',
  })
  @ApiResponse({ status: 404, description: 'Actividad no encontrada' })
  generateQuestions(
    @CurrentUser() user: User,
    @Body() dto: GenerateQuestionsDto,
  ) {
    return this.verificationService.generateQuestions(user, dto);
  }

  @Post('preguntas/evaluar')
  @ApiOperation({ summary: 'Evaluar respuestas de verificación con IA' })
  @ApiResponse({
    status: 201,
    description: 'Respuestas evaluadas correctamente',
  })
  @ApiResponse({
    status: 400,
    description: 'No hay preguntas generadas para esta actividad',
  })
  @ApiResponse({ status: 404, description: 'Actividad no encontrada' })
  evaluateQuestions(
    @CurrentUser() user: User,
    @Body() dto: EvaluateQuestionsDto,
  ) {
    return this.verificationService.evaluateQuestions(user, dto);
  }

  @Post('desbloqueo-manual')
  @ApiOperation({ summary: 'Solicitar desbloqueo manual de una actividad' })
  @ApiResponse({
    status: 201,
    description: 'Desbloqueo aplicado según modo de rutina',
  })
  @ApiResponse({ status: 400, description: 'La actividad ya fue completada' })
  @ApiResponse({ status: 404, description: 'Actividad no encontrada' })
  manualUnlock(@CurrentUser() user: User, @Body() dto: ManualUnlockDto) {
    return this.verificationService.manualUnlock(user, dto);
  }
}
