package com.briva.app

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.Settings
import com.facebook.react.bridge.*
import org.json.JSONArray

class AppBlockerModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName() = "AppBlocker"

    @ReactMethod
    fun setBlockedApps(packages: ReadableArray, promise: Promise) {
        try {
            val prefs = reactApplicationContext
                .getSharedPreferences("AppBlocker", Context.MODE_PRIVATE)
            val jsonArray = JSONArray()
            for (i in 0 until packages.size()) {
                jsonArray.put(packages.getString(i))
            }
            prefs.edit().putString("blockedApps", jsonArray.toString()).apply()
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("ERROR", e.message)
        }
    }

    // Guarda los rangos horarios Y arranca el Foreground Service
    @ReactMethod
    fun setScheduledActivities(activitiesJson: String, promise: Promise) {
        try {
            val prefs = reactApplicationContext
                .getSharedPreferences("AppBlocker", Context.MODE_PRIVATE)
            prefs.edit().putString("scheduledActivities", activitiesJson).apply()

            // Recalcular estado inmediatamente
            BlockingScheduler.updateBlockingState(reactApplicationContext)

            // Arrancar el foreground service para garantizar persistencia
            BlockingForegroundService.start(reactApplicationContext)

            android.util.Log.d("AppBlocker", "Actividades guardadas + servicio arrancado: $activitiesJson")
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("ERROR", e.message)
        }
    }

    @ReactMethod
    fun getBlockingPermissionMode(promise: Promise) {
        promise.resolve("usage")
    }

    @ReactMethod
    fun isUsageAccessGranted(promise: Promise) {
        promise.resolve(UsageBlockingMonitor.hasUsageAccess(reactApplicationContext))
    }

    @ReactMethod
    fun openUsageAccessSettings(promise: Promise) {
        try {
            val intent = Intent(
                Settings.ACTION_USAGE_ACCESS_SETTINGS,
                Uri.parse("package:" + reactApplicationContext.packageName)
            ).apply { flags = Intent.FLAG_ACTIVITY_NEW_TASK }
            if (intent.resolveActivity(reactApplicationContext.packageManager) != null) {
                reactApplicationContext.startActivity(intent)
            } else {
                reactApplicationContext.startActivity(Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS).apply {
                    flags = Intent.FLAG_ACTIVITY_NEW_TASK
                })
            }
            promise.resolve(true)
        } catch (error: Exception) {
            promise.reject("SETTINGS_ERROR", error.message)
        }
    }

    @ReactMethod
    fun ensureMonitoring(promise: Promise) {
        if (UsageBlockingMonitor.hasUsageAccess(reactApplicationContext) &&
            Settings.canDrawOverlays(reactApplicationContext)) {
            BlockingForegroundService.start(reactApplicationContext)
        }
        promise.resolve(true)
    }

    @ReactMethod
    fun requiresOverlayPermission(promise: Promise) {
        promise.resolve(true)
    }

    @ReactMethod
    fun canDrawOverlays(promise: Promise) {
        promise.resolve(Settings.canDrawOverlays(reactApplicationContext))
    }

    @ReactMethod
    fun openOverlaySettings(promise: Promise) {
        try {
            reactApplicationContext.startActivity(Intent(
                Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                Uri.parse("package:" + reactApplicationContext.packageName)
            ).apply { flags = Intent.FLAG_ACTIVITY_NEW_TASK })
            promise.resolve(true)
        } catch (error: Exception) {
            promise.reject("SETTINGS_ERROR", error.message)
        }
    }

    @ReactMethod
    fun enableBlocking(promise: Promise) {
        try {
            val prefs = reactApplicationContext
                .getSharedPreferences("AppBlocker", Context.MODE_PRIVATE)
            prefs.edit().putBoolean("blockingEnabled", true).apply()
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("ERROR", e.message)
        }
    }

    @ReactMethod
    fun disableBlocking(promise: Promise) {
        try {
            val prefs = reactApplicationContext
                .getSharedPreferences("AppBlocker", Context.MODE_PRIVATE)
            prefs.edit().putBoolean("blockingEnabled", false).apply()
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("ERROR", e.message)
        }
    }
}
