import { create } from 'zustand';
import { UserConfig, BlockedApp } from '../types/config.types';
import { getConfig, getBlockedApps } from '../api/config';

interface ConfigState {
    config: UserConfig | null;
    blockedApps: BlockedApp[];           // ← nuevo
    loadConfig: () => Promise<void>;
    setConfig: (config: UserConfig) => void;
    setBlockedApps: (apps: BlockedApp[]) => void; // ← nuevo
}

export const useConfigStore = create<ConfigState>((set) => ({
    config: null,
    blockedApps: [],                     // ← nuevo

    loadConfig: async () => {
        try {
            const [config, blockedApps] = await Promise.all([
                getConfig(),
                getBlockedApps(),        // carga ambas juntas
            ]);
            set({ config, blockedApps });
        } catch {
            console.log('No se pudo cargar la config');
        }
    },

    setConfig: (config) => set({ config }),
    setBlockedApps: (apps) => set({ blockedApps: apps }), // ← nuevo
}));