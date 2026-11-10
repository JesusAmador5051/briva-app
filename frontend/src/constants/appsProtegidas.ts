// Apps que NUNCA se pueden bloquear:
// - BRIVA: el usuario necesita ver y completar su actividad.
// - Cámara: la verificación por foto abre la cámara del sistema.

export const PAQUETE_BRIVA = 'com.briva.app';

const PAQUETES_CAMARA = new Set([
    'com.android.camera',
    'com.android.camera2',
    'com.google.android.GoogleCamera',
    'com.sec.android.app.camera',      // Samsung
    'com.miui.camera',                 // Xiaomi
    'com.mi.android.globalcamera',     // Xiaomi
    'com.huawei.camera',               // Huawei
    'com.oppo.camera',                 // Oppo
    'com.coloros.camera',              // Oppo / Realme (ColorOS)
    'com.oneplus.camera',              // OnePlus
    'com.motorola.camera',             // Motorola
    'com.motorola.camera3',            // Motorola
    'com.asus.camera',                 // Asus
    'com.sonyericsson.android.camera', // Sony
    'com.lge.camera',                  // LG
    'com.transsion.camera',            // Tecno / Infinix
]);

export const esAppProtegida = (appPackage: string): boolean => {
    if (!appPackage) return false;
    if (appPackage === PAQUETE_BRIVA) return true;
    if (PAQUETES_CAMARA.has(appPackage)) return true;
    // Respaldo para fabricantes que no estén en la lista
    return appPackage.toLowerCase().includes('camera');
};

export const filtrarAppsBloqueables = <T extends { appPackage: string }>(apps: T[]): T[] =>
    apps.filter((a) => !esAppProtegida(a.appPackage));