import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

// Protege rutas que requieren un access token válido
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}

// Valida el refresh token y verifica que coincida con el hash en BD
@Injectable()
export class JwtRefreshGuard extends AuthGuard('jwt-refresh') {}
