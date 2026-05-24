import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { google } from 'googleapis';
import { GoogleCalendarToken } from './entities/google-calendar-token.entity';
import { Activity } from '../activities/entities/activity.entity';
import { NotificationsService } from '../notifications/notifications.service';

const BRIVA_CALENDAR_NAME = 'Briva';

@Injectable()
export class GoogleCalendarService {
  private readonly logger = new Logger(GoogleCalendarService.name);

  constructor(
    @InjectRepository(GoogleCalendarToken)
    private readonly tokenRepo: Repository<GoogleCalendarToken>,
    @InjectRepository(Activity)
    private readonly activityRepo: Repository<Activity>,
    private readonly notificationsService: NotificationsService,
  ) {}

  // Crea el cliente OAuth2 con las credenciales de la app
  private createOAuthClient() {
    return new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_REDIRECT_URI,
    );
  }

  // Intercambia el code por tokens, crea el calendario Briva y guarda todo
  async connect(userId: string, code: string): Promise<void> {
    const oauth2Client = this.createOAuthClient();
    const { tokens } = await oauth2Client.getToken(code);

    if (!tokens.access_token) {
      throw new Error('No se obtuvo el access_token de Google');
    }

    // Si Google no manda refresh_token reutilizamos el que ya teníamos guardado
    const existingToken = await this.tokenRepo.findOne({ where: { userId } });

    const refreshToken = tokens.refresh_token ?? existingToken?.refreshToken;

    if (!refreshToken) {
      throw new Error(
        'No se obtuvo el refresh_token. El usuario debe revocar los permisos desde su cuenta de Google y volver a vincular.',
      );
    }

    oauth2Client.setCredentials(tokens);
    const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

    const calendarList = await calendar.calendarList.list();
    const existing = calendarList.data.items?.find(
      (c) => c.summary === BRIVA_CALENDAR_NAME,
    );

    let calendarId: string;

    if (existing?.id) {
      calendarId = existing.id;
    } else {
      const newCalendar = await calendar.calendars.insert({
        requestBody: { summary: BRIVA_CALENDAR_NAME },
      });
      calendarId = newCalendar.data.id!;
    }

    const tokenRecord = existingToken ?? this.tokenRepo.create({ userId });
    tokenRecord.accessToken = tokens.access_token;
    tokenRecord.refreshToken = refreshToken;
    tokenRecord.expiresAt = new Date(
      tokens.expiry_date ?? Date.now() + 3600_000,
    );
    tokenRecord.calendarId = calendarId;
    tokenRecord.syncEnabled = true;
    tokenRecord.lastError = null;

    await this.tokenRepo.save(tokenRecord);
  }

  // Revoca el token en Google y elimina el registro local
  async disconnect(userId: string): Promise<void> {
    const tokenRecord = await this.tokenRepo.findOne({ where: { userId } });
    if (!tokenRecord) return;

    try {
      const oauth2Client = this.createOAuthClient();
      await oauth2Client.revokeToken(tokenRecord.accessToken);
    } catch {
      // Si la revocación falla en Google, igual eliminamos localmente
      this.logger.warn(
        `No se pudo revocar token de Google para user ${userId}`,
      );
    }

    await this.tokenRepo.remove(tokenRecord);
  }

  // Devuelve el estado actual de la sincronización
  async getStatus(userId: string): Promise<{
    connected: boolean;
    syncEnabled: boolean;
    lastSyncAt: Date | null;
    lastError: string | null;
  }> {
    const tokenRecord = await this.tokenRepo.findOne({ where: { userId } });

    if (!tokenRecord) {
      return {
        connected: false,
        syncEnabled: false,
        lastSyncAt: null,
        lastError: null,
      };
    }

    return {
      connected: true,
      syncEnabled: tokenRecord.syncEnabled,
      lastSyncAt: tokenRecord.lastSyncAt,
      lastError: tokenRecord.lastError,
    };
  }

  async syncActivity(
    userId: string,
    activity: Activity,
    action: 'create' | 'update' | 'delete',
  ): Promise<void> {
    const tokenRecord = await this.tokenRepo.findOne({ where: { userId } });

    // Sin token vinculado o sync desactivado: no hace nada
    if (!tokenRecord || !tokenRecord.syncEnabled) return;

    try {
      const oauth2Client = this.createOAuthClient();
      oauth2Client.setCredentials({
        access_token: tokenRecord.accessToken,
        refresh_token: tokenRecord.refreshToken,
        expiry_date: tokenRecord.expiresAt.getTime(),
      });

      // Refresca el token si está próximo a expirar
      const now = Date.now();
      if (tokenRecord.expiresAt.getTime() - now < 5 * 60_000) {
        const { credentials } = await oauth2Client.refreshAccessToken();
        tokenRecord.accessToken = credentials.access_token!;
        tokenRecord.expiresAt = new Date(
          credentials.expiry_date ?? now + 3600_000,
        );
        await this.tokenRepo.save(tokenRecord);
        oauth2Client.setCredentials(credentials);
      }

      const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
      const endDatetime = new Date(
        activity.startDatetime.getTime() + activity.estimatedDuration * 60_000,
      );

      if (action === 'create') {
        const event = await calendar.events.insert({
          calendarId: tokenRecord.calendarId,
          requestBody: {
            summary: activity.title,
            description: activity.description ?? undefined,
            start: { dateTime: activity.startDatetime.toISOString() },
            end: { dateTime: endDatetime.toISOString() },
          },
        });

        // Guarda el gcEventId para poder editar/eliminar después
        await this.activityRepo.update(activity.id, {
          gcEventId: event.data.id!,
          gcSyncError: null,
        });
      } else if (action === 'update' && activity.gcEventId) {
        await calendar.events.update({
          calendarId: tokenRecord.calendarId,
          eventId: activity.gcEventId,
          requestBody: {
            summary: activity.title,
            description: activity.description ?? undefined,
            start: { dateTime: activity.startDatetime.toISOString() },
            end: { dateTime: endDatetime.toISOString() },
          },
        });

        await this.activityRepo.update(activity.id, { gcSyncError: null });
      } else if (action === 'delete' && activity.gcEventId) {
        await calendar.events.delete({
          calendarId: tokenRecord.calendarId,
          eventId: activity.gcEventId,
        });
      }

      // Actualiza lastSyncAt en el token
      await this.tokenRepo.update(tokenRecord.id, {
        lastSyncAt: new Date(),
        lastError: null,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Error desconocido';
      this.logger.error(
        `Error sincronizando actividad ${activity.id}: ${message}`,
      );

      // Solo persiste el error si la acción no es delete,
      // porque en delete la actividad ya fue eliminada de la BD
      if (action !== 'delete') {
        try {
          // Persiste el error en la actividad para el retry manual
          await this.activityRepo.update(activity.id, { gcSyncError: message });

          // Notifica al usuario dentro de la app
          await this.notifysyncError(userId, activity.title);
        } catch {
          this.logger.warn(
            `No se pudo persistir error de sync para actividad ${activity.id}`,
          );
        }
      }
    }
  }

  // Reintenta manualmente la sync de una actividad fallida
  async retrySync(userId: string, activityId: string): Promise<void> {
    const activity = await this.activityRepo.findOne({
      where: { id: activityId, userId },
    });

    if (!activity) return;

    // Si no tiene gcEventId es porque el create original falló, reintenta como create
    const action = activity.gcEventId ? 'update' : 'create';
    await this.syncActivity(userId, activity, action);
  }

  private async notifysyncError(
    userId: string,
    activityTitle: string,
  ): Promise<void> {
    try {
      await this.notificationsService.sendSyncErrorNotification(
        userId,
        activityTitle,
      );
    } catch {
      this.logger.warn(
        `No se pudo enviar notificación de error de sync a user ${userId}`,
      );
    }
  }
}
