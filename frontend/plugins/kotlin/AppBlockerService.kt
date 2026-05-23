package com.briva.app

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.AccessibilityServiceInfo
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.view.accessibility.AccessibilityEvent
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import org.json.JSONArray

class AppBlockerService : AccessibilityService() {

    private lateinit var prefs: SharedPreferences
    private var lastBlockedPackage: String? = null
    private var lastEventTime: Long = 0
    private val handler = Handler(Looper.getMainLooper())
    private var overlayView: View? = null
    private lateinit var windowManager: WindowManager

    // Watchdog: revisa el horario cada 10s aunque no haya eventos de ventana.
    // Cubre el caso de que el usuario ya esté dentro de una app bloqueada
    // cuando comienza la sesión (sin haber cambiado de ventana).
    private val watchdogRunnable = object : Runnable {
        override fun run() {
            BlockingScheduler.updateBlockingState(applicationContext)
            handler.postDelayed(this, 10_000)
        }
    }

    override fun onServiceConnected() {
        super.onServiceConnected()
        prefs = getSharedPreferences("AppBlocker", Context.MODE_PRIVATE)
        windowManager = getSystemService(WINDOW_SERVICE) as WindowManager

        val info = AccessibilityServiceInfo().apply {
            eventTypes = AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED
            feedbackType = AccessibilityServiceInfo.FEEDBACK_GENERIC
            notificationTimeout = 50
            flags = AccessibilityServiceInfo.FLAG_REPORT_VIEW_IDS or
                    AccessibilityServiceInfo.DEFAULT
        }
        serviceInfo = info

        // Arrancar el watchdog al conectar
        handler.post(watchdogRunnable)
        android.util.Log.d("AppBlocker", "Servicio conectado — watchdog iniciado")
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        if (event?.eventType != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) return
        val packageName = event.packageName?.toString() ?: return
        if (overlayView != null) return

        // Recalcular estado desde horario — no depende de React Native
        BlockingScheduler.updateBlockingState(applicationContext)

        if (!isBlockingEnabled()) return

        val ignoredPackages = setOf(
            applicationContext.packageName,
            "com.android.systemui",
            "com.android.settings",
            "com.miui.securitycenter",
            "com.miui.permcenter",
            "com.mi.android.globallauncher",
            "com.miui.home",
            "com.android.launcher3",
            "com.miui.recents",
        )
        if (packageName in ignoredPackages) return

        val className = event.className?.toString() ?: ""
        if (className.contains("BlockScreenActivity")) return

        val now = System.currentTimeMillis()
        if (packageName == lastBlockedPackage && (now - lastEventTime) < 3000) return

        if (isAppBlocked(packageName)) {
            lastBlockedPackage = packageName
            lastEventTime = now
            android.util.Log.d("AppBlocker", "Bloqueando: $packageName")
            handler.post { showOverlay(getAppName(packageName)) }
        } else {
            lastBlockedPackage = null
        }
    }

    private fun isBlockingEnabled(): Boolean {
        prefs = getSharedPreferences("AppBlocker", Context.MODE_PRIVATE)
        return prefs.getBoolean("blockingEnabled", false)
    }

    private fun showOverlay(appName: String) {
        if (!Settings.canDrawOverlays(this)) return
        if (overlayView != null) return

        val layout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setBackgroundColor(Color.parseColor("#0D1B3E"))
            setPadding(64, 0, 64, 64)
        }

        val icon = TextView(this).apply {
            text = "🚫"
            textSize = 64f
            gravity = Gravity.CENTER
        }

        val titulo = TextView(this).apply {
            text = "App bloqueada"
            textSize = 28f
            setTextColor(Color.WHITE)
            gravity = Gravity.CENTER
            typeface = Typeface.DEFAULT_BOLD
            setPadding(0, 32, 0, 16)
        }

        val mensaje = TextView(this).apply {
            text = "$appName está bloqueada\ndurante tu sesión de trabajo"
            textSize = 16f
            setTextColor(Color.parseColor("#AAAAAA"))
            gravity = Gravity.CENTER
            setPadding(0, 0, 0, 48)
        }

        val btnVolver = Button(this).apply {
            text = "Volver al inicio"
            textSize = 16f
            setTextColor(Color.WHITE)
            setBackgroundColor(Color.parseColor("#1FA9A6"))
            setPadding(48, 24, 48, 24)
            setOnClickListener {
            // NO limpiar lastBlockedPackage aquí
            lastEventTime = System.currentTimeMillis() + 3000  // ← extiende el cooldown 3s extra
            removeOverlay()
            val home = Intent(Intent.ACTION_MAIN).apply {
                addCategory(Intent.CATEGORY_HOME)
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK
            }
            startActivity(home)
}
        }

        layout.addView(icon)
        layout.addView(titulo)
        layout.addView(mensaje)
        layout.addView(btnVolver)

        val type = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
        } else {
            @Suppress("DEPRECATION")
            WindowManager.LayoutParams.TYPE_SYSTEM_ALERT
        }

        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.MATCH_PARENT,
            WindowManager.LayoutParams.MATCH_PARENT,
            type,
            WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or
                    WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS or
                    WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
                    WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON or
                    WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON,
            PixelFormat.OPAQUE
        )
        params.gravity = Gravity.TOP or Gravity.START
        params.x = 0
        params.y = 0

        try {
            windowManager.addView(layout, params)
            overlayView = layout
        } catch (e: Exception) {
            android.util.Log.e("AppBlocker", "Error añadiendo overlay: ${e.message}")
        }
    }

    private fun removeOverlay() {
        overlayView?.let {
            try { windowManager.removeView(it) } catch (e: Exception) {}
            overlayView = null
        }
    }

    override fun onInterrupt() {
        handler.removeCallbacks(watchdogRunnable)
        handler.post { removeOverlay() }
    }

    override fun onDestroy() {
        super.onDestroy()
        handler.removeCallbacks(watchdogRunnable)
        handler.post { removeOverlay() }
        handler.removeCallbacksAndMessages(null)
    }

    private fun isAppBlocked(packageName: String): Boolean {
        prefs = getSharedPreferences("AppBlocker", Context.MODE_PRIVATE)
        val json = prefs.getString("blockedApps", "[]") ?: "[]"
        return try {
            val array = JSONArray(json)
            for (i in 0 until array.length()) {
                if (array.getString(i) == packageName) return true
            }
            false
        } catch (e: Exception) { false }
    }

    private fun getAppName(packageName: String): String {
        return try {
            val pm = applicationContext.packageManager
            val info = pm.getApplicationInfo(packageName, 0)
            pm.getApplicationLabel(info).toString()
        } catch (e: Exception) { packageName }
    }
}