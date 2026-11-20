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
    fun isAccessibilityEnabled(promise: Promise) {
        try {
            val enabledServices = android.provider.Settings.Secure.getString(
                reactApplicationContext.contentResolver,
                android.provider.Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES
            ) ?: ""

            val packageName = reactApplicationContext.packageName
            val serviceName = "$packageName/${packageName}.AppBlockerService"
            val isEnabled = enabledServices.split(":")
                .any { it.trim().equals(serviceName, ignoreCase = true) }

            android.util.Log.d("AppBlocker", "Servicios activos: $enabledServices")
            android.util.Log.d("AppBlocker", "Buscando: $serviceName → $isEnabled")

            promise.resolve(isEnabled)
        } catch (e: Exception) {
            promise.resolve(false)
        }
    }

    @ReactMethod
    fun requiresOverlayPermission(promise: Promise) {
        promise.resolve(false)
    }

    @ReactMethod
    fun canDrawOverlays(promise: Promise) {
        promise.resolve(Settings.canDrawOverlays(reactApplicationContext))
    }

    @ReactMethod
    fun openAccessibilitySettings(promise: Promise) {
        try {
            val intent = Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK
            }
            reactApplicationContext.startActivity(intent)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("ERROR", e.message)
        }
    }

    @ReactMethod
    fun openOverlaySettings(promise: Promise) {
        try {
            val intent = Intent(
                Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                Uri.parse("package:${reactApplicationContext.packageName}")
            ).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK
            }
            reactApplicationContext.startActivity(intent)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("ERROR", e.message)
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
