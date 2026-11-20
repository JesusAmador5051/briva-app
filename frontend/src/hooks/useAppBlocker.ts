import { useEffect, useState } from 'react';
import { NativeModules, AppState } from 'react-native';

import { useConfigStore } from '../store/configStore';
import { esAppProtegida } from '../constants/appsProtegidas';

const AppBlocker = NativeModules.AppBlocker;

export const useAppBlocker = () => {
    const [isAccessibilityEnabled, setIsAccessibilityEnabled] = useState(true);
    const [canDrawOverlays, setCanDrawOverlays] = useState(true);
    const [permisosCargados, setPermisosCargados] = useState(false);
    const [requiresOverlayPermission, setRequiresOverlayPermission] = useState(true);
    const [blockingPermissionMode, setBlockingPermissionMode] = useState<'accessibility' | 'usage'>('accessibility');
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

    const checkPermissions = async (): Promise<{ accessibility: boolean; overlays: boolean } | null> => {
        try {
            if (!AppBlocker) return null;
            const mode = AppBlocker.getBlockingPermissionMode
                ? await AppBlocker.getBlockingPermissionMode()
                : 'accessibility';
            setBlockingPermissionMode(mode);
            const requiereSuperposicion = AppBlocker.requiresOverlayPermission
                ? await AppBlocker.requiresOverlayPermission()
                : true;
            const [accessibility, overlays] = await Promise.all([
                mode === 'usage' ? AppBlocker.isUsageAccessGranted() : AppBlocker.isAccessibilityEnabled(),
                requiereSuperposicion ? AppBlocker.canDrawOverlays() : Promise.resolve(true),
            ]);
            setRequiresOverlayPermission(requiereSuperposicion);
            setIsAccessibilityEnabled(accessibility);
            setCanDrawOverlays(overlays);
            if (mode === 'usage' && accessibility && overlays) await AppBlocker.ensureMonitoring();
            return { accessibility, overlays };
        } catch (e) {
            console.warn('Error verificando permisos:', e);
            return null;
        } finally {
            setPermisosCargados(true);
        }
    };

    const openAccessibilitySettings = async () => {
        if (blockingPermissionMode === 'usage') await AppBlocker.openUsageAccessSettings();
        else await AppBlocker.openAccessibilitySettings();
    };

    const openOverlaySettings = async () => {
        await AppBlocker.openOverlaySettings();
    };

    const syncBlockedApps = async (packageNames: string[]) => {
        try {
            // Nunca mandamos al nativo BRIVA ni la cámara, aunque ya estuvieran guardadas
            const seguras = packageNames.filter((p) => !esAppProtegida(p));
            await AppBlocker.setBlockedApps(seguras);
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
        requiresOverlayPermission,
        blockingPermissionMode,
        canDrawOverlays,
        permisosCargados,
        allPermissionsGranted,
        openAccessibilitySettings,
        openOverlaySettings,
        syncBlockedApps,
        checkPermissions,
        enableBlocking,
        disableBlocking,
    };
};
