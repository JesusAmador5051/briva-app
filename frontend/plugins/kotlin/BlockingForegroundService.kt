package com.briva.app

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import androidx.core.app.NotificationCompat

// Foreground Service: muestra una notificación permanente que le dice a Android
// "no me mates, estoy haciendo algo importante". Sin esto, MIUI/Xiaomi mata el
// proceso a los pocos minutos de cerrar la app.
class BlockingForegroundService : Service() {

    private val handler = Handler(Looper.getMainLooper())
    private val CHANNEL_ID = "briva_blocking_channel"
    private val NOTIFICATION_ID = 1001

    // Watchdog: cada 15s recalcula si hay actividad activa.
    // Esto cubre el caso de que el AccessibilityService no dispare eventos
    // (ej. el usuario ya estaba en la app bloqueada cuando empezó la sesión).
    private val watchdogRunnable = object : Runnable {
        override fun run() {
            BlockingScheduler.updateBlockingState(applicationContext)
            handler.postDelayed(this, 15_000)
        }
    }

    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()
        startForeground(NOTIFICATION_ID, buildNotification())
        handler.post(watchdogRunnable)
        android.util.Log.d("AppBlocker", "BlockingForegroundService iniciado")
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        // START_STICKY: si Android mata el servicio, lo reinicia automáticamente
        return START_STICKY
    }

    override fun onDestroy() {
        super.onDestroy()
        handler.removeCallbacks(watchdogRunnable)
        android.util.Log.d("AppBlocker", "BlockingForegroundService destruido — se reiniciará solo")
    }

    override fun onBind(intent: Intent?): IBinder? = null

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "BRIVA - Sesión activa",
                NotificationManager.IMPORTANCE_LOW // LOW = sin sonido, sin vibración
            ).apply {
                description = "Indica que hay una sesión de trabajo activa"
                setShowBadge(false)
            }
            val manager = getSystemService(NotificationManager::class.java)
            manager.createNotificationChannel(channel)
        }
    }

    private fun buildNotification(): Notification {
        val openAppIntent = Intent(this, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK
        }
        val pendingIntent = PendingIntent.getActivity(
            this, 0, openAppIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("BRIVA activo")
            .setContentText("Protegiendo tu sesión de trabajo")
            .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
            .setContentIntent(pendingIntent)
            .setOngoing(true)       // no se puede deslizar para quitar
            .setSilent(true)        // sin sonido ni vibración
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .build()
    }

    companion object {
        fun start(context: Context) {
            val intent = Intent(context, BlockingForegroundService::class.java)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(intent)
            } else {
                context.startService(intent)
            }
        }

        fun stop(context: Context) {
            context.stopService(Intent(context, BlockingForegroundService::class.java))
        }
    }
}