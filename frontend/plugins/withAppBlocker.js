const { withAndroidManifest, withDangerousMod } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

// ─── 1. Copiar archivos Kotlin al proyecto Android ───────────────────────────
const withKotlinFiles = (config) => {
    return withDangerousMod(config, [
        'android',
        async (config) => {
            const packagePath = 'com/briva/app';
            const destDir = path.join(
                config.modRequest.platformProjectRoot,
                'app/src/main/java',
                packagePath
            );
            const srcDir = path.join(
                config.modRequest.projectRoot,
                'plugins/kotlin'
            );

            fs.mkdirSync(destDir, { recursive: true });

            const files = fs.readdirSync(srcDir).filter(f => f.endsWith('.kt'));
            for (const file of files) {
                fs.copyFileSync(
                    path.join(srcDir, file),
                    path.join(destDir, file)
                );
                console.log(`[withAppBlocker] Copiado: ${file}`);
            }

            return config;
        },
    ]);
};

// ─── 2. Copiar accessibility_service_config.xml ──────────────────────────────
const withAccessibilityConfig = (config) => {
    return withDangerousMod(config, [
        'android',
        async (config) => {
            const destDir = path.join(
                config.modRequest.platformProjectRoot,
                'app/src/main/res/xml'
            );
            fs.mkdirSync(destDir, { recursive: true });

            const src = path.join(
                config.modRequest.projectRoot,
                'plugins/accessibility_service_config.xml'
            );
            const dest = path.join(destDir, 'accessibility_service_config.xml');

            if (fs.existsSync(src)) {
                fs.copyFileSync(src, dest);
                console.log('[withAppBlocker] Copiado: accessibility_service_config.xml');
            }

            return config;
        },
    ]);
};

// ─── 3. Inyectar string accessibility_service_description en strings.xml ─────
const withAccessibilityString = (config) => {
    return withDangerousMod(config, [
        'android',
        async (config) => {
            const stringsPath = path.join(
                config.modRequest.platformProjectRoot,
                'app/src/main/res/values/strings.xml'
            );

            let content = fs.readFileSync(stringsPath, 'utf8');

            if (!content.includes('accessibility_service_description')) {
                content = content.replace(
                    '</resources>',
                    '  <string name="accessibility_service_description">Briva necesita acceso de accesibilidad para bloquear aplicaciones</string>\n</resources>'
                );
                fs.writeFileSync(stringsPath, content, 'utf8');
                console.log('[withAppBlocker] String accessibility_service_description inyectado en strings.xml');
            }

            return config;
        },
    ]);
};

// ─── 4. Inyectar permisos y servicios en AndroidManifest.xml ─────────────────
const withAppBlockerManifest = (config) => {
    return withAndroidManifest(config, async (config) => {
        const manifest = config.modResults;
        const app = manifest.manifest.application[0];

        const permissionsToAdd = [
            'android.permission.SYSTEM_ALERT_WINDOW',
            'android.permission.RECEIVE_BOOT_COMPLETED',
            'android.permission.FOREGROUND_SERVICE',
            'android.permission.FOREGROUND_SERVICE_DATA_SYNC',
        ];
        const removedPermissions = new Set([
            'android.permission.RECORD_AUDIO',
            'android.permission.QUERY_ALL_PACKAGES',
            'android.permission.PACKAGE_USAGE_STATS',
            'android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS',
        ]);

        if (!manifest.manifest['uses-permission']) {
            manifest.manifest['uses-permission'] = [];
        }
        manifest.manifest['uses-permission'] = manifest.manifest['uses-permission']
            .filter(p => !removedPermissions.has(p.$['android:name']));
        manifest.manifest.$['xmlns:tools'] = 'http://schemas.android.com/tools';
        for (const permission of removedPermissions) {
            manifest.manifest['uses-permission'].push({
                $: { 'android:name': permission, 'tools:node': 'remove' },
            });
        }
        manifest.manifest.queries ??= [{}];
        manifest.manifest.queries[0].intent ??= [];
        const queries = manifest.manifest.queries[0].intent;
        if (!queries.some(intent => intent.category?.some(category =>
            category.$['android:name'] === 'android.intent.category.LAUNCHER'))) {
            queries.push({
                action: [{ $: { 'android:name': 'android.intent.action.MAIN' } }],
                category: [{ $: { 'android:name': 'android.intent.category.LAUNCHER' } }],
            });
        }

        for (const permission of permissionsToAdd) {
            const exists = manifest.manifest['uses-permission'].some(
                (p) => p.$['android:name'] === permission
            );
            if (!exists) {
                manifest.manifest['uses-permission'].push({
                    $: { 'android:name': permission },
                });
            }
        }

        if (!app.activity) app.activity = [];
        const blockScreenExists = app.activity.some(
            (a) => a.$['android:name'] === '.BlockScreenActivity'
        );
        if (!blockScreenExists) {
            app.activity.push({
                $: {
                    'android:name': '.BlockScreenActivity',
                    'android:exported': 'true',
                    'android:theme': '@android:style/Theme.NoTitleBar.Fullscreen',
                    'android:launchMode': 'singleInstance',
                    'android:taskAffinity': 'com.briva.app.blocker',
                    'android:excludeFromRecents': 'true',
                    'android:showOnLockScreen': 'true',
                    'android:turnScreenOn': 'true',
                },
            });
        }

        if (!app.service) app.service = [];
        const accessibilityServiceExists = app.service.some(
            (s) => s.$['android:name'] === '.AppBlockerService'
        );
        if (!accessibilityServiceExists) {
            app.service.push({
                $: {
                    'android:name': '.AppBlockerService',
                    'android:exported': 'true',
                    'android:label': 'BRIVA - Bloqueo de Apps',
                    'android:permission': 'android.permission.BIND_ACCESSIBILITY_SERVICE',
                    'android:stopWithTask': 'false',
                },
                'intent-filter': [
                    {
                        action: [
                            { $: { 'android:name': 'android.accessibilityservice.AccessibilityService' } },
                        ],
                    },
                ],
                'meta-data': [
                    {
                        $: {
                            'android:name': 'android.accessibilityservice',
                            'android:resource': '@xml/accessibility_service_config',
                        },
                    },
                ],
            });
        }

        const foregroundServiceExists = app.service.some(
            (s) => s.$['android:name'] === '.BlockingForegroundService'
        );
        if (!foregroundServiceExists) {
            app.service.push({
                $: {
                    'android:name': '.BlockingForegroundService',
                    'android:exported': 'false',
                    'android:foregroundServiceType': 'dataSync',
                    'android:stopWithTask': 'false',
                },
            });
        }

        if (!app.receiver) app.receiver = [];
        const bootReceiverExists = app.receiver.some(
            (r) => r.$['android:name'] === '.BootReceiver'
        );
        if (!bootReceiverExists) {
            app.receiver.push({
                $: {
                    'android:name': '.BootReceiver',
                    'android:exported': 'true',
                },
                'intent-filter': [
                    {
                        action: [
                            { $: { 'android:name': 'android.intent.action.BOOT_COMPLETED' } },
                        ],
                    },
                ],
            });
        }

        return config;
    });
};


// ─── 5. Copiar block.png a res/drawable ──────────────────────────────────────
const withBlockImage = (config) => {
    return withDangerousMod(config, [
        'android',
        async (config) => {
            const destDir = path.join(
                config.modRequest.platformProjectRoot,
                'app/src/main/res/drawable'
            );
            fs.mkdirSync(destDir, { recursive: true });

            const src = path.join(
                config.modRequest.projectRoot,
                'assets/block.png'
            );
            const dest = path.join(destDir, 'block.png');

            if (fs.existsSync(src)) {
                fs.copyFileSync(src, dest);
                console.log('[withAppBlocker] Copiado: block.png → res/drawable');
            } else {
                console.warn('[withAppBlocker] ADVERTENCIA: assets/block.png no encontrado');
            }

            return config;
        },
    ]);
};

// ─── Plugin principal: combina los cuatro ────────────────────────────────────
const withAppBlocker = (config) => {
    config = withKotlinFiles(config);
    config = withAccessibilityConfig(config);
    config = withBlockImage(config);
    config = withAccessibilityString(config);
    config = withAppBlockerManifest(config);
    return config;
};

module.exports = withAppBlocker;
