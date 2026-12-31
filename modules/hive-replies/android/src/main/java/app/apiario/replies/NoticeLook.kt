package app.apiario.replies

import android.Manifest
import android.app.KeyguardManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat

private const val ICON = "expo.modules.notifications.default_notification_icon"
private const val COLOR = "expo.modules.notifications.default_notification_color"
private const val UNLOCK_TRIES = 15
private const val UNLOCK_WAIT_MS = 200L

internal const val NOTICE_GONE_AFTER_MS = 8000L

internal fun canShowNotice(context: Context, channel: String): Boolean {
  val allowed = Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU ||
    ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED
  val manager = NotificationManagerCompat.from(context)
  return allowed && (Build.VERSION.SDK_INT < Build.VERSION_CODES.O || manager.getNotificationChannel(channel) != null)
}

internal fun noticeBase(context: Context, channel: String): NotificationCompat.Builder {
  val settings = context.packageManager.getApplicationInfo(context.packageName, PackageManager.GET_META_DATA).metaData
  val icon = settings?.getInt(ICON)?.takeIf { it != 0 } ?: context.applicationInfo.icon
  val builder = NotificationCompat.Builder(context, channel).setSmallIcon(icon).setPriority(NotificationCompat.PRIORITY_HIGH)
  settings?.getInt(COLOR)?.takeIf { it != 0 }?.let { builder.setColor(ContextCompat.getColor(context, it)) }
  return builder
}

internal fun answerBroadcast(context: Context, intent: Intent, writes: Boolean): PendingIntent {
  val kind = when {
    !writes -> PendingIntent.FLAG_IMMUTABLE
    Build.VERSION.SDK_INT >= Build.VERSION_CODES.S -> PendingIntent.FLAG_MUTABLE
    else -> 0
  }
  return PendingIntent.getBroadcast(context, 0, intent, kind or PendingIntent.FLAG_UPDATE_CURRENT)
}

internal fun waitForUnlock(context: Context): Boolean {
  val keyguard = context.getSystemService(KeyguardManager::class.java)
  repeat(UNLOCK_TRIES) {
    if (!keyguard.isDeviceLocked) return true
    Thread.sleep(UNLOCK_WAIT_MS)
  }
  return !keyguard.isDeviceLocked
}

internal fun String.clip(size: Int): String = if (length <= size) this else take(size - 1).trimEnd() + "…"
