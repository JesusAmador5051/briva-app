package com.briva.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == Intent.ACTION_BOOT_COMPLETED) {
            android.util.Log.d("AppBlocker", "Boot completado — arrancando servicio persistente")
            // Recalcular estado con los horarios guardados
            BlockingScheduler.updateBlockingState(context)
            // Arrancar el foreground service para que persista
            BlockingForegroundService.start(context)
        }
    }
}