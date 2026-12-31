package app.apiario.replies.calls

import android.annotation.SuppressLint
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.RingtoneManager
import android.os.Build
import androidx.annotation.RequiresApi
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.app.Person
import app.apiario.replies.noticeBase

private const val RINGING_CHANNEL = "calls-ringing"
private const val TALKING_CHANNEL = "calls-talking"
private const val NOTICE = 7401
private val RING_PATTERN = longArrayOf(0, 1000, 1000)

@RequiresApi(Build.VERSION_CODES.UPSIDE_DOWN_CAKE)
internal object CallNotice {
  @SuppressLint("MissingPermission", "FullScreenIntentPolicy")
  fun show(context: Context, look: CallLook) {
    createChannels(context)
    val rings = look.state == CallState.ARRIVING
    val screen = screenIntent(context, answers = false)
    val card = noticeBase(context, if (rings) RINGING_CHANNEL else TALKING_CHANNEL)
      .setCategory(NotificationCompat.CATEGORY_CALL)
      .setContentText(textOf(context, look))
      .setContentIntent(screen)
      .setFullScreenIntent(screen, rings)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setStyle(styleOf(context, look, rings))
    if (rings) {
      card.setPriority(NotificationCompat.PRIORITY_MAX)
    } else {
      card.addAction(0, if (look.muted) "Ligar microfone" else "Mudo", order(context, CallReceiver.MICROPHONE))
    }
    look.startedAt?.let { card.setUsesChronometer(true).setShowWhen(true).setWhen(it) }
    val notice = card.build()
    if (rings) notice.flags = notice.flags or Notification.FLAG_INSISTENT
    NotificationManagerCompat.from(context).notify(NOTICE, notice)
  }

  fun leave(context: Context) = NotificationManagerCompat.from(context).cancel(NOTICE)

  private fun textOf(context: Context, look: CallLook): String =
    when (look.state) {
      CallState.CONNECTING -> "Conectando"
      CallState.RINGING -> "Chamando"
      CallState.RETURNING -> "Voltando"
      else -> look.subtitle.ifEmpty { callOf(context, look.tool) }
    }

  private fun styleOf(context: Context, look: CallLook, rings: Boolean): NotificationCompat.CallStyle {
    val caller = Person.Builder().setName(look.name).setImportant(true).build()
    return if (rings) {
      NotificationCompat.CallStyle.forIncomingCall(
        caller,
        order(context, CallReceiver.HANG_UP),
        screenIntent(context, answers = true),
      )
    } else {
      NotificationCompat.CallStyle.forOngoingCall(caller, order(context, CallReceiver.HANG_UP))
    }
  }

  private fun screenIntent(context: Context, answers: Boolean): PendingIntent =
    PendingIntent.getActivity(
      context,
      if (answers) 1 else 0,
      CallActivity.intent(context, answers),
      PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )

  private fun order(context: Context, action: String): PendingIntent =
    PendingIntent.getBroadcast(
      context,
      0,
      Intent(context, CallReceiver::class.java).setAction(action),
      PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )

  private fun createChannels(context: Context) {
    val sound = AudioAttributes.Builder()
      .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
      .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
      .build()
    context.getSystemService(NotificationManager::class.java).createNotificationChannels(
      listOf(
        NotificationChannel(RINGING_CHANNEL, "Ligações", NotificationManager.IMPORTANCE_HIGH).apply {
          setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE), sound)
          enableVibration(true)
          vibrationPattern = RING_PATTERN
          setShowBadge(false)
        },
        NotificationChannel(TALKING_CHANNEL, "Ligação em andamento", NotificationManager.IMPORTANCE_DEFAULT).apply {
          setSound(null, null)
          enableVibration(false)
          setShowBadge(false)
        },
      ),
    )
  }
}

internal fun callOf(context: Context, tool: String): String {
  val name = context.getSystemService(NotificationManager::class.java).getNotificationChannel(tool)?.name
  return if (name.isNullOrEmpty()) "Ligação" else "Ligação: $name"
}
