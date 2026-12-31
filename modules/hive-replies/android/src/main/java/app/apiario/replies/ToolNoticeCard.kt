package app.apiario.replies

import android.annotation.SuppressLint
import android.app.Notification
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.util.Base64
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.app.RemoteInput
import androidx.core.os.bundleOf
import app.apiario.widgets.openIntent

internal const val EXTRA_NOTICE = "notice"
internal const val EXTRA_ACTION = "action"

private const val TAG = "tool:"
private const val EXTRA_IDS = "app.apiario.notices"
private const val MOST_ACTIONS = 3

internal object ToolNoticeCard {
  fun show(context: Context, notice: ToolNotice, problem: String? = null, answerable: Boolean = true) {
    val card = card(context, notice, problem ?: notice.body)
      .setCategory(NotificationCompat.CATEGORY_MESSAGE)
      .setSilent(problem == null && notice.push.quiet)
    if (answerable) notice.actions.take(MOST_ACTIONS).forEach { card.addAction(button(context, notice, it)) }
    post(context, notice, card)
  }

  fun tell(context: Context, notice: ToolNotice, text: String, leaves: Boolean) {
    val card = card(context, notice, text).setSilent(true)
    if (leaves) card.setTimeoutAfter(NOTICE_GONE_AFTER_MS)
    post(context, notice, card)
  }

  fun leave(context: Context, notice: ToolNotice) =
    NotificationManagerCompat.from(context).cancel(tagOf(notice), 0)

  fun dismiss(context: Context, ids: Collection<String>) {
    val manager = NotificationManagerCompat.from(context)
    manager.activeNotifications
      .filter { shown -> shown.tag?.startsWith(TAG) == true && idsOf(shown.notification).any(ids::contains) }
      .forEach { manager.cancel(it.tag, it.id) }
  }

  fun idsOf(context: Context, notice: ToolNotice): List<String> =
    NotificationManagerCompat.from(context).activeNotifications
      .filter { it.tag == tagOf(notice) }
      .flatMap { idsOf(it.notification) }
      .plus(notice.push.id)
      .distinct()

  private fun idsOf(shown: Notification): List<String> = shown.extras.getStringArray(EXTRA_IDS)?.toList().orEmpty()

  private fun card(context: Context, notice: ToolNotice, text: String): NotificationCompat.Builder =
    noticeBase(context, notice.push.tool)
      .setContentTitle(notice.title)
      .setContentText(text)
      .setStyle(NotificationCompat.BigTextStyle().bigText(text))
      .setSubText(notice.subtitle.ifEmpty { null })
      .setLargeIcon(ToolNoticeFace.of(notice))
      .addExtras(bundleOf(EXTRA_IDS to idsOf(context, notice).toTypedArray()))
      .setContentIntent(pageIntent(context, notice.url))
      .setAutoCancel(true)
      .setVisibility(NotificationCompat.VISIBILITY_PRIVATE)
      .setPublicVersion(locked(context, notice.push))

  private fun locked(context: Context, push: ToolPush): Notification =
    noticeBase(context, push.tool).setContentTitle(push.title).setContentText(push.message).build()

  private fun button(context: Context, notice: ToolNotice, action: ToolAction): NotificationCompat.Action {
    val pressed = action.opens?.let { pageIntent(context, it) } ?: answerIntent(context, notice, action)
    val button = NotificationCompat.Action.Builder(0, action.label, pressed)
      .setAuthenticationRequired(true)
      .setAllowGeneratedReplies(false)
    if (action.writes) button.addRemoteInput(RemoteInput.Builder(WRITTEN).setLabel(action.placeholder).build())
    return button.build()
  }

  private fun answerIntent(context: Context, notice: ToolNotice, action: ToolAction): PendingIntent {
    val intent = Intent(context, ToolAnswerReceiver::class.java)
      .setData(Uri.fromParts("apiario-notice", "${notice.push.tool}/${notice.push.id}/${action.id}", null))
      .putExtra(EXTRA_NOTICE, notice.toJson())
      .putExtra(EXTRA_ACTION, action.id)
    return answerBroadcast(context, intent, action.writes)
  }

  private fun pageIntent(context: Context, url: String): PendingIntent {
    val page = Base64.encodeToString(url.toByteArray(), Base64.URL_SAFE or Base64.NO_WRAP or Base64.NO_PADDING)
    return openIntent(context, "page/$page")
  }

  @SuppressLint("MissingPermission")
  private fun post(context: Context, notice: ToolNotice, card: NotificationCompat.Builder) {
    if (canShowNotice(context, notice.push.tool)) {
      NotificationManagerCompat.from(context).notify(tagOf(notice), 0, card.build())
    }
  }

  private fun tagOf(notice: ToolNotice) = TAG + notice.url
}
