import { create } from 'zustand';
import { UserConfig } from '../types/config.types';
import { getConfig } from '../api/config';

interface ConfigState {
    config: UserConfig | null;
    loadConfig: () => Promise<void>;
    setConfig: (config: UserConfig) => void;
}

export const useConfigStore = create<ConfigState>((set) => ({
    config: null,

    loadConfig: async () => {
        try {
            const data = await getConfig();
            set({ config: data });
        } catch {
            console.log('No se pudo cargar la config');
        }
    },

    setConfig: (config) => set({ config }),
}));