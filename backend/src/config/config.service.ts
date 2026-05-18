import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { BlockedApp } from './entities/blocked-app.entity';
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

    private readonly dataSource: DataSource,
  ) {}

  async getConfig(userId: string) {
    const user = await this.usersRepository.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('Usuario no encontrado');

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
    };
  }

  async updateConfig(userId: string, dto: UpdateConfigDto) {
    const user = await this.usersRepository.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('Usuario no encontrado');

    if (dto.routineMode !== undefined) user.routineMode = dto.routineMode;
    if (dto.rewardsEnabled !== undefined)
      user.rewardsEnabled = dto.rewardsEnabled;
    if (dto.timezone !== undefined) user.timezone = dto.timezone;

    if (dto.pomodoroDefaults) {
      const p = dto.pomodoroDefaults;
      if (p.workMinutes !== undefined) user.pomodoroWorkMinutes = p.workMinutes;
      if (p.shortBreakMinutes !== undefined)
        user.pomodoroShortBreak = p.shortBreakMinutes;
      if (p.longBreakMinutes !== undefined)
        user.pomodoroLongBreak = p.longBreakMinutes;
      if (p.cycles !== undefined) user.pomodoroCycles = p.cycles;
    }

    await this.usersRepository.save(user);
    return this.getConfig(userId);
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
