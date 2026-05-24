package com.briva.app

import android.content.Context
import org.json.JSONArray

object BlockingScheduler {

    fun updateBlockingState(context: Context) {
        val prefs = context.getSharedPreferences("AppBlocker", Context.MODE_PRIVATE)
        val json = prefs.getString("scheduledActivities", "[]") ?: "[]"

        val now = System.currentTimeMillis()
        var activeActivityName = ""
        val shouldBlock = try {
            val array = JSONArray(json)
            var found = false
            for (i in 0 until array.length()) {
                val act = array.getJSONObject(i)
                val start = act.getLong("startMs")
                val durationMs = act.getLong("durationMs")
                val end = start + durationMs
                if (now >= start && now <= end) {
                    found = true
                    activeActivityName = act.optString("nombre", "")
                    break
                }
            }
            found
        } catch (e: Exception) {
            false
        }

        prefs.edit()
            .putBoolean("blockingEnabled", shouldBlock)
            .putString("activeActivityName", activeActivityName)
            .apply()
    }
}