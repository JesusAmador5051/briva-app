package com.briva.app

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat

// Foreground Service: muestra una notificación permanente que le dice a Android
// "no me mates, estoy haciendo algo importante". Sin esto, MIUI/Xiaomi mata el
// proceso a los pocos minutos de cerrar la app.
class BlockingForegroundService : Service() {

    private val handler = Handler(Looper.getMainLooper())
    private val CHANNEL_ID = "briva_blocking_channel"
    private val NOTIFICATION_ID = 1001

    // Watchdog: cada 15s recalcula si hay actividad activa.
    private val watchdogRunnable = object : Runnable {
        override fun run() {
            BlockingScheduler.updateBlockingState(applicationContext)
            handler.postDelayed(this, 15_000)
        }
    }

    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()
        goForeground()
        isRunning = true
        handler.post(watchdogRunnable)
        android.util.Log.d("AppBlocker", "BlockingForegroundService iniciado")
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        // IMPORTANTE: Android exige llamar startForeground() cada vez que alguien
        // ejecuta startForegroundService(), no solo en onCreate. Si no, crashea con
        // ForegroundServiceDidNotStartInTimeException.
        goForeground()
        return START_STICKY
    }

    override fun onDestroy() {
        super.onDestroy()
        isRunning = false
        handler.removeCallbacks(watchdogRunnable)
        android.util.Log.d("AppBlocker", "BlockingForegroundService destruido")
    }

    override fun onBind(intent: Intent?): IBinder? = null

    private fun goForeground() {
        try {
            val type = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC
            } else {
                0
            }
            ServiceCompat.startForeground(this, NOTIFICATION_ID, buildNotification(), type)
        } catch (e: Exception) {
            // Si el sistema no permite el foreground (ej. restricciones de Android 12+),
            // nos detenemos en lugar de dejar que la app crashee.
            android.util.Log.e("AppBlocker", "No se pudo iniciar foreground: ${e.message}")
            stopSelf()
        }
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "BRIVA - Sesión activa",
                NotificationManager.IMPORTANCE_LOW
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
            .setOngoing(true)
            .setSilent(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .build()
    }

    companion object {
        @Volatile
        var isRunning = false

        fun start(context: Context) {
            // Si ya está corriendo no lo relanzamos: cada relanzamiento es una
            // oportunidad de que Android espere un startForeground() a tiempo.
            if (isRunning) return

            try {
                val intent = Intent(context, BlockingForegroundService::class.java)
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    context.startForegroundService(intent)
                } else {
                    context.startService(intent)
                }
            } catch (e: Exception) {
                // Ej. Android 12+ no permite arrancarlo desde segundo plano,
                // o Android 15 desde BootReceiver con tipo dataSync.
                android.util.Log.e("AppBlocker", "No se pudo arrancar el servicio: ${e.message}")
            }
        }

        fun stop(context: Context) {
            context.stopService(Intent(context, BlockingForegroundService::class.java))
        }
    }
}