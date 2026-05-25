import { useEffect, useState } from 'react';
import { NativeModules, AppState } from 'react-native';

import { useConfigStore } from '../store/configStore';

const AppBlocker = NativeModules.AppBlocker;

export const useAppBlocker = () => {
    const [isAccessibilityEnabled, setIsAccessibilityEnabled] = useState(true);
    const [canDrawOverlays, setCanDrawOverlays] = useState(true);
    const [permisosCargados, setPermisosCargados] = useState(false);
    const blockedApps = useConfigStore((state) => state.blockedApps);

    useEffect(() => {
        checkPermissions();
        const subscription = AppState.addEventListener('change', (state) => {
            if (state === 'active') checkPermissions();
        });
        return () => subscription.remove();
    }, []);

    useEffect(() => {
        if (blockedApps.length === 0) return;
        const packageNames = blockedApps.map((a) => a.appPackage);
        syncBlockedApps(packageNames);
    }, [blockedApps]);

    const checkPermissions = async () => {
        try {
            if (!AppBlocker) return;
            const [accessibility, overlays] = await Promise.all([
                AppBlocker.isAccessibilityEnabled(),
                AppBlocker.canDrawOverlays(),
            ]);
            setIsAccessibilityEnabled(accessibility);
            setCanDrawOverlays(overlays);
        } catch (e) {
            console.warn('Error verificando permisos:', e);
        } finally {
            setPermisosCargados(true);
        }
    };

    const openAccessibilitySettings = async () => {
        await AppBlocker.openAccessibilitySettings();
    };

    const openOverlaySettings = async () => {
        await AppBlocker.openOverlaySettings();
    };

    const syncBlockedApps = async (packageNames: string[]) => {
        try {
            await AppBlocker.setBlockedApps(packageNames);
            return true;
        } catch (e) {
            console.warn('Error sincronizando apps:', e);
            return false;
        }
    };

    const enableBlocking = async () => {
        try {
            await AppBlocker.enableBlocking();
        } catch (e) {
            console.warn('Error activando bloqueo:', e);
        }
    };

    const disableBlocking = async () => {
        try {
            await AppBlocker.disableBlocking();
        } catch (e) {
            console.warn('Error desactivando bloqueo:', e);
        }
    };

    const allPermissionsGranted = !permisosCargados || (isAccessibilityEnabled && canDrawOverlays);

    return {
        isAccessibilityEnabled,
        canDrawOverlays,
        allPermissionsGranted,
        openAccessibilitySettings,
        openOverlaySettings,
        syncBlockedApps,
        checkPermissions,
        enableBlocking,
        disableBlocking,
    };
};