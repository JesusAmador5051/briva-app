package com.briva.app

import android.app.Activity
import android.content.Intent
import android.os.Bundle
import android.view.WindowManager
import android.os.Build


class BlockScreenActivity : Activity() {

    private var userChoseToLeave = false  // ← controlar si el usuario decidió salir

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        android.util.Log.d("AppBlocker", "BlockScreenActivity onCreate ejecutado")

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true)
            setTurnScreenOn(true)
        }

        window.addFlags(
            WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
            WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON or
            WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON or
            WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD
        )


        val appName = intent.getStringExtra("appName") ?: "esta app"

        val layout = android.widget.LinearLayout(this).apply {
            orientation = android.widget.LinearLayout.VERTICAL
            gravity = android.view.Gravity.CENTER
            setBackgroundColor(android.graphics.Color.parseColor("#0D1B3E"))
            setPadding(64, 64, 64, 64)
        }

        val icon = android.widget.TextView(this).apply {
            text = "🚫"
            textSize = 64f
            gravity = android.view.Gravity.CENTER
        }

        val titulo = android.widget.TextView(this).apply {
            text = "App bloqueada"
            textSize = 28f
            setTextColor(android.graphics.Color.WHITE)
            gravity = android.view.Gravity.CENTER
            typeface = android.graphics.Typeface.DEFAULT_BOLD
            setPadding(0, 32, 0, 16)
        }

        val mensaje = android.widget.TextView(this).apply {
            text = "$appName está bloqueada\ndurante tu sesión de trabajo"
            textSize = 16f
            setTextColor(android.graphics.Color.parseColor("#AAAAAA"))
            gravity = android.view.Gravity.CENTER
            setPadding(0, 0, 0, 48)
        }

        val btnVolver = android.widget.Button(this).apply {
            text = "Volver al inicio"
            textSize = 16f
            setTextColor(android.graphics.Color.WHITE)
            setBackgroundColor(android.graphics.Color.parseColor("#1FA9A6"))
            setPadding(48, 24, 48, 24)
            setOnClickListener { goHome() }
        }

        layout.addView(icon)
        layout.addView(titulo)
        layout.addView(mensaje)
        layout.addView(btnVolver)
        setContentView(layout)
    }

    private fun goHome() {
        userChoseToLeave = true
        val home = Intent(Intent.ACTION_MAIN).apply {
            addCategory(Intent.CATEGORY_HOME)
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK
        }
        startActivity(home)
        finishAffinity()
    }

    override fun onBackPressed() {
        goHome()
    }

    // Solo cerrar si el usuario eligió irse — NO cerrar automáticamente
    override fun onPause() {
        super.onPause()
        if (!userChoseToLeave) {
            // El sistema pausó esta actividad (ej. notificación) — volver a traerla al frente
            val intent = Intent(this, BlockScreenActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_REORDER_TO_FRONT
            }
            startActivity(intent)
        }
    }
}