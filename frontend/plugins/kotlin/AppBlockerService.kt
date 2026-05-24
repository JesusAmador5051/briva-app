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

        handler.post(watchdogRunnable)
        android.util.Log.d("AppBlocker", "Servicio conectado — watchdog iniciado")
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        if (event?.eventType != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) return
        val packageName = event.packageName?.toString() ?: return
        if (overlayView != null) return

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

        val activeActivity = prefs.getString("activeActivityName", "") ?: ""


        // ── Fondo oscuro semitransparente ──────────────────────────────────
        val root = android.widget.FrameLayout(this).apply {
            setBackgroundColor(Color.parseColor("#B3000000"))
        }

        // ── Card blanca centrada ───────────────────────────────────────────
        val card = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER_HORIZONTAL
            setPadding(80, 64, 80, 64)
            background = android.graphics.drawable.GradientDrawable().apply {
                setColor(Color.WHITE)
                cornerRadius = 56f
            }
        }

        // ── Imagen block.png ───────────────────────────────────────────────
        val imagen = android.widget.ImageView(this).apply {
            try {
                val resId = resources.getIdentifier("block", "drawable", packageName)
                if (resId != 0) setImageResource(resId)
            } catch (e: Exception) {}
            layoutParams = LinearLayout.LayoutParams(460, 460).apply {
                gravity = Gravity.CENTER_HORIZONTAL
                bottomMargin = 40
            }
            scaleType = android.widget.ImageView.ScaleType.FIT_CENTER
        }

        // ── Título ─────────────────────────────────────────────────────────
        val titulo = TextView(this).apply {
            text = "Aplicación bloqueada"
            textSize = 18f
            setTextColor(Color.parseColor("#1FA9A6"))
            gravity = Gravity.CENTER
            typeface = Typeface.DEFAULT_BOLD
            setPadding(0, 0, 0, 24)
        }

        // ── Mensaje ────────────────────────────────────────────────────────
        val mensaje = TextView(this).apply {
            if (activeActivity.isNotEmpty()) {
                val spannable = android.text.SpannableStringBuilder()
                spannable.append("Tienes en curso:\n")
                val start = spannable.length
                spannable.append(activeActivity)
                spannable.setSpan(
                    android.text.style.StyleSpan(android.graphics.Typeface.BOLD),
                    start, spannable.length,
                    android.text.Spannable.SPAN_EXCLUSIVE_EXCLUSIVE
                )
                spannable.append("\n\nEsta app está bloqueada\ndurante esta actividad")
                text = spannable
            } else {
                text = "Esta aplicación está protegida,\npara más información ingresa a\nla app a ver la actividad en este horario"
            }
            textSize = 14f
            setTextColor(Color.parseColor("#1FA9A6"))
            gravity = Gravity.CENTER
            setPadding(0, 0, 0, 48)
            setLineSpacing(0f, 1.5f)
        }

        // ── Botón Volver ───────────────────────────────────────────────────
        val btnVolver = Button(this).apply {
            text = "Volver"
            textSize = 16f
            setTextColor(Color.WHITE)
            typeface = Typeface.DEFAULT_BOLD
            background = android.graphics.drawable.GradientDrawable().apply {
                setColor(Color.parseColor("#C85E02"))
                cornerRadius = 40f
            }
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, 128
            )
            setOnClickListener {
                lastEventTime = System.currentTimeMillis() + 3000
                removeOverlay()
                val home = Intent(Intent.ACTION_MAIN).apply {
                    addCategory(Intent.CATEGORY_HOME)
                    flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK
                }
                startActivity(home)
            }
        }

        card.addView(imagen)
        card.addView(titulo)
        card.addView(mensaje)
        card.addView(btnVolver)

        // ── Card centrada con márgenes ─────────────────────────────────────
        root.addView(card, android.widget.FrameLayout.LayoutParams(
            android.widget.FrameLayout.LayoutParams.MATCH_PARENT,
            android.widget.FrameLayout.LayoutParams.WRAP_CONTENT
        ).apply {
            gravity = Gravity.CENTER
            leftMargin = 72
            rightMargin = 72
        })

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
            PixelFormat.TRANSLUCENT
        )
        params.gravity = Gravity.TOP or Gravity.START
        params.x = 0
        params.y = 0

        try {
            windowManager.addView(root, params)
            overlayView = root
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