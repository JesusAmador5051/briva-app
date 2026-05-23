import {
  Body,
  Controller,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
  ParseFilePipe,
  MaxFileSizeValidator,
  FileTypeValidator,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiOperation,
  ApiResponse,
  ApiTags,
  ApiBody,
} from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt.guards';
import { User } from '../users/entities/user.entity';
import { EvaluateQuestionsDto } from './dto/evaluate-questions.dto';
import { GenerateQuestionsDto } from './dto/generate-questions.dto';
import { ManualUnlockDto } from './dto/manual-unlock.dto';
import { VerifyPhotoDto } from './dto/verify-photo.dto';
import { VerificationService } from './verification.service';
import { CompleteActivityDto } from './dto/complete-activity.dto';

@ApiTags('Verificacion')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('verificacion')
export class VerificationController {
  constructor(private readonly verificationService: VerificationService) {}

  @Post('foto')
  @UseInterceptors(FileInterceptor('image'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Verificar actividad mediante fotografía' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        activityId: { type: 'string', format: 'uuid' },
        image: { type: 'string', format: 'binary' },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'Resultado del análisis de la foto',
  })
  @ApiResponse({
    status: 400,
    description: 'Método de verificación no compatible',
  })
  @ApiResponse({ status: 404, description: 'Actividad no encontrada' })
  verifyPhoto(
    @CurrentUser() user: User,
    @Body() dto: VerifyPhotoDto,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({
            maxSize: 1024 * 1024 * 5,
            message: 'La imagen no debe pesar más de 5MB',
          }),
          new FileTypeValidator({ fileType: 'image/(jpeg|png|jpg|webp)' }),
        ],
      }),
    )
    file: Express.Multer.File,
  ) {
    return this.verificationService.verifyPhoto(user, dto, file);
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

  @Post('completar')
  @ApiOperation({ summary: 'Completar actividad sin verificación' })
  @ApiResponse({
    status: 201,
    description: 'Actividad completada correctamente',
  })
  @ApiResponse({
    status: 400,
    description: 'La actividad requiere verificación',
  })
  @ApiResponse({ status: 404, description: 'Actividad no encontrada' })
  completeWithoutVerification(
    @CurrentUser() user: User,
    @Body() dto: CompleteActivityDto,
  ) {
    return this.verificationService.completeWithoutVerification(user, dto);
  }
}
