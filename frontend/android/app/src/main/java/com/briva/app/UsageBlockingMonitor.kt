package com.briva.app

import android.app.AppOpsManager
import android.app.KeyguardManager
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.PixelFormat
import android.os.PowerManager
import android.os.Process
import android.provider.Settings
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import org.json.JSONArray

/** Consulta únicamente eventos recientes de apps para aplicar la lista elegida por el usuario. */
class UsageBlockingMonitor(private val context: Context) {
    private val prefs = context.getSharedPreferences("AppBlocker", Context.MODE_PRIVATE)
    private val manager = context.getSystemService(Context.WINDOW_SERVICE) as WindowManager
    private val usage = context.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
    private val power = context.getSystemService(Context.POWER_SERVICE) as PowerManager
    private val keyguard = context.getSystemService(Context.KEYGUARD_SERVICE) as KeyguardManager
    private var lastQuery = System.currentTimeMillis() - 60_000
    private var foregroundPackage: String? = null
    private var overlay: View? = null

    fun update() {
        if (!power.isInteractive || keyguard.isKeyguardLocked ||
            !hasUsageAccess(context) || !Settings.canDrawOverlays(context)) {
            clear()
            foregroundPackage = null
            lastQuery = System.currentTimeMillis() - 60_000
            return
        }
        val now = System.currentTimeMillis()
        val events = usage.queryEvents(lastQuery, now) ?: return
        lastQuery = now
        val event = UsageEvents.Event()
        while (events.hasNextEvent()) {
            events.getNextEvent(event)
            when (event.eventType) {
                UsageEvents.Event.ACTIVITY_RESUMED -> foregroundPackage = event.packageName
                UsageEvents.Event.ACTIVITY_PAUSED -> {
                    if (foregroundPackage == event.packageName) foregroundPackage = null
                }
            }
        }
        val packageName = foregroundPackage
        val blocked = prefs.getBoolean("blockingEnabled", false) &&
            packageName != null && packageName != context.packageName && isBlocked(packageName)
        if (!blocked) {
            clear()
        } else if (overlay == null) {
            show(packageName!!)
        }
    }

    private fun isBlocked(packageName: String): Boolean {
        val packages = JSONArray(prefs.getString("blockedApps", "[]") ?: "[]")
        return (0 until packages.length()).any { packages.optString(it) == packageName }
    }

    private fun show(packageName: String) {
        val root = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(40, 40, 40, 40)
            setBackgroundColor(Color.parseColor("#F0FAFA"))
        }
        val appName = try {
            val pm = context.packageManager
            pm.getApplicationLabel(pm.getApplicationInfo(packageName, 0)).toString()
        } catch (_: Exception) { "Esta aplicación" }
        val title = TextView(context).apply {
            text = "$appName está bloqueada"
            textSize = 24f
            gravity = Gravity.CENTER
            setTextColor(Color.parseColor("#0D1B3E"))
        }
        val description = TextView(context).apply {
            text = "Actividad en curso: " + prefs.getString("activeActivityName", "Sesión de trabajo")
            textSize = 16f
            gravity = Gravity.CENTER
            setPadding(0, 24, 0, 32)
            setTextColor(Color.parseColor("#0F766E"))
        }
        val back = Button(context).apply {
            text = "Volver al inicio"
            setOnClickListener {
                context.startActivity(Intent(Intent.ACTION_MAIN).apply {
                    addCategory(Intent.CATEGORY_HOME)
                    flags = Intent.FLAG_ACTIVITY_NEW_TASK
                })
                foregroundPackage = null
                clear()
            }
        }
        root.addView(title)
        root.addView(description)
        root.addView(back)
        manager.addView(root, WindowManager.LayoutParams(
            WindowManager.LayoutParams.MATCH_PARENT,
            WindowManager.LayoutParams.MATCH_PARENT,
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
            WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT,
        ))
        overlay = root
    }

    fun clear() {
        overlay?.let { view ->
            try { manager.removeView(view) } catch (_: IllegalArgumentException) {}
        }
        overlay = null
    }

    companion object {
        fun hasUsageAccess(context: Context): Boolean {
            val ops = context.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
            return ops.checkOpNoThrow(
                AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), context.packageName,
            ) == AppOpsManager.MODE_ALLOWED
        }
    }
}
