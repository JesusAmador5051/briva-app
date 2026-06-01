import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { BlockedApp } from './entities/blocked-app.entity';
import { NotificationConfig } from './entities/notification-config.entity';
import { UpdateConfigDto } from './dto/update-config.dto';
import { UpdateRoutineModeDto } from './dto/update-routine-mode.dto';
import { BlockedAppItemDto } from './dto/blocked-app.dto';

@Injectable()
export class ConfigService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,

    @InjectRepository(BlockedApp)
    private readonly blockedAppsRepository: Repository<BlockedApp>,

    @InjectRepository(NotificationConfig)
    private readonly notificationConfigRepository: Repository<NotificationConfig>,

    private readonly dataSource: DataSource,
  ) {}

  private async findOrCreateNotificationConfig(
    userId: string,
  ): Promise<NotificationConfig> {
    let config = await this.notificationConfigRepository.findOne({
      where: { userId },
    });

    if (!config) {
      config = this.notificationConfigRepository.create({ userId });
      await this.notificationConfigRepository.save(config);
    }

    return config;
  }

  async getConfig(userId: string) {
    const user = await this.usersRepository.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('Usuario no encontrado');

    const notifConfig = await this.findOrCreateNotificationConfig(userId);

    return {
      routineMode: user.routineMode,
      rewardsEnabled: user.rewardsEnabled,
      timezone: user.timezone,
      pomodoroDefaults: {
        workMinutes: user.pomodoroWorkMinutes,
        shortBreakMinutes: user.pomodoroShortBreak,
        longBreakMinutes: user.pomodoroLongBreak,
        cycles: user.pomodoroCycles,
      },
      notifications: {
        globalEnabled: notifConfig.globalEnabled,
        notifyUpcoming: notifConfig.notifyUpcoming,
        notifyOverdue: notifConfig.notifyOverdue,
        anticipationMinutes: notifConfig.anticipationMinutes,
        silenceStart: notifConfig.silenceStart,
        silenceEnd: notifConfig.silenceEnd,
      },
    };
  }

  async updateConfig(userId: string, dto: UpdateConfigDto) {
    const user = await this.usersRepository.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('Usuario no encontrado');

    if (dto.routineMode !== undefined) user.routineMode = dto.routineMode;
    if (dto.rewardsEnabled !== undefined)
      user.rewardsEnabled = dto.rewardsEnabled;
    if (dto.timezone !== undefined) user.timezone = dto.timezone;

    if (dto.pomodoroDefaults)
      this.applyPomodoroDefaults(user, dto.pomodoroDefaults);

    if (dto.notifications)
      await this.applyNotificationConfig(userId, dto.notifications);

    await this.usersRepository.save(user);
    return this.getConfig(userId);
  }

  private applyPomodoroDefaults(
    user: User,
    p: NonNullable<UpdateConfigDto['pomodoroDefaults']>,
  ) {
    if (p.workMinutes !== undefined) user.pomodoroWorkMinutes = p.workMinutes;
    if (p.shortBreakMinutes !== undefined)
      user.pomodoroShortBreak = p.shortBreakMinutes;
    if (p.longBreakMinutes !== undefined)
      user.pomodoroLongBreak = p.longBreakMinutes;
    if (p.cycles !== undefined) user.pomodoroCycles = p.cycles;
  }

  private async applyNotificationConfig(
    userId: string,
    n: NonNullable<UpdateConfigDto['notifications']>,
  ) {
    const notifConfig = await this.findOrCreateNotificationConfig(userId);

    if (n.globalEnabled !== undefined)
      notifConfig.globalEnabled = n.globalEnabled;
    if (n.notifyUpcoming !== undefined)
      notifConfig.notifyUpcoming = n.notifyUpcoming;
    if (n.notifyOverdue !== undefined)
      notifConfig.notifyOverdue = n.notifyOverdue;
    if (n.anticipationMinutes !== undefined)
      notifConfig.anticipationMinutes = n.anticipationMinutes;
    if (n.silenceStart !== undefined)
      notifConfig.silenceStart = n.silenceStart ?? null;
    if (n.silenceEnd !== undefined)
      notifConfig.silenceEnd = n.silenceEnd ?? null;

    await this.notificationConfigRepository.save(notifConfig);
  }

  async getRoutineMode(userId: string) {
    const user = await this.usersRepository.findOne({
      where: { id: userId },
      select: ['routineMode'],
    });
    if (!user) throw new NotFoundException('Usuario no encontrado');
    return { routineMode: user.routineMode };
  }

  async updateRoutineMode(userId: string, dto: UpdateRoutineModeDto) {
    const result = await this.usersRepository.update(
      { id: userId },
      { routineMode: dto.routineMode },
    );
    if (result.affected === 0)
      throw new NotFoundException('Usuario no encontrado');
    return { routineMode: dto.routineMode };
  }

  async getBlockedApps(userId: string) {
    return this.blockedAppsRepository.find({ where: { userId } });
  }

  async updateBlockedApps(userId: string, apps: BlockedAppItemDto[]) {
    await this.dataSource.transaction(async (manager) => {
      await manager.delete(BlockedApp, { userId });

      if (apps.length > 0) {
        const entities = apps.map((app) =>
          manager.create(BlockedApp, {
            userId,
            appPackage: app.appPackage,
            priorityLevel: app.priorityLevel,
          }),
        );
        await manager.save(BlockedApp, entities);
      }
    });

    return this.blockedAppsRepository.find({ where: { userId } });
  }
}
