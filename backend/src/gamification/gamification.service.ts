import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Not, Repository } from 'typeorm';
import { toZonedTime, format } from 'date-fns-tz';
import { subDays } from 'date-fns';
import {
  Activity,
  ActivityStatus,
} from '../activities/entities/activity.entity';
import { User } from '../users/entities/user.entity';
import {
  VerificationAttempt,
  XpBreakdown,
} from '../verification/entities/verification-attempt.entity';

export interface HistoryEntry {
  activityId: string;
  title: string;
  completedAt: Date;
  xpEarned: number;
  xpBreakdown: XpBreakdown | null;
}

@Injectable()
export class GamificationService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Activity)
    private readonly activityRepo: Repository<Activity>,
    @InjectRepository(VerificationAttempt)
    private readonly attemptRepo: Repository<VerificationAttempt>,
  ) {}

  // Aplica el XP de una actividad completada al usuario y evalúa la racha
  async applyXp(user: User, xpBreakdown: XpBreakdown): Promise<void> {
    if (!user.rewardsEnabled || xpBreakdown.total <= 0) return;

    const tz = user.timezone || 'America/Tijuana';
    const todayInUserTz = this.getTodayInTimezone(tz);
    const newStreak = this.resolveStreakUpdate(user, todayInUserTz, tz);

    await this.userRepo.update(user.id, {
      xp: () => `xp + ${xpBreakdown.total}`,
      currentStreak: newStreak,
      lastStreakDate: todayInUserTz,
    });
  }

  // XP total, racha actual y estado del sistema de recompensas
  async getSummary(
    user: User,
  ): Promise<{ xp: number; currentStreak: number; rewardsEnabled: boolean }> {
    const fresh = await this.userRepo.findOneOrFail({
      where: { id: user.id },
    });
    return {
      xp: fresh.xp,
      currentStreak: fresh.currentStreak,
      rewardsEnabled: fresh.rewardsEnabled,
    };
  }

  // Historial paginado de actividades completadas con XP y desglose
  // incluye actividades sin verificación y desbloqueos manuales
  async getHistory(
    user: User,
    page: number,
    limit: number,
  ): Promise<{ data: HistoryEntry[]; total: number }> {
    const [activities, total] = await this.activityRepo.findAndCount({
      where: { userId: user.id, status: ActivityStatus.COMPLETED },
      order: { completedAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    if (activities.length === 0) return { data: [], total };

    const activityIds = activities.map((a) => a.id);

    // xpBreakdown NOT NULL cubre: verificación aprobada + desbloqueo manual (breakdown en ceros)
    const attempts = await this.attemptRepo.find({
      where: {
        activityId: In(activityIds),
        xpBreakdown: Not(IsNull()),
      },
    });

    const attemptByActivityId = new Map(attempts.map((a) => [a.activityId, a]));

    const data: HistoryEntry[] = activities.map((activity) => ({
      activityId: activity.id,
      title: activity.title,
      completedAt: activity.completedAt!,
      xpEarned: activity.xpEarned,
      xpBreakdown: attemptByActivityId.get(activity.id)?.xpBreakdown ?? null,
    }));

    return { data, total };
  }

  //Retorna la fecha actual en la zona horaria del usuario
  private getTodayInTimezone(timezone: string): string {
    const zonedNow = toZonedTime(new Date(), timezone);
    return format(zonedNow, 'yyyy-MM-dd', { timeZone: timezone });
  }

  // Determina el nuevo valor de currentStreak
  private resolveStreakUpdate(
    user: User,
    todayInUserTz: string,
    tz: string,
  ): number {
    if (user.lastStreakDate === todayInUserTz) return user.currentStreak;

    const zonedNow = toZonedTime(new Date(), tz);
    const yesterdayInUserTz = format(subDays(zonedNow, 1), 'yyyy-MM-dd', {
      timeZone: tz,
    });

    if (user.lastStreakDate === yesterdayInUserTz)
      return user.currentStreak + 1;

    return 1;
  }
}
