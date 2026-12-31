package app.apiario.replies

import android.content.Context
import android.os.Build
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.ProcessLifecycleOwner
import app.apiario.replies.calls.ToolCalls
import com.google.firebase.messaging.RemoteMessage
import expo.modules.notifications.service.ExpoFirebaseMessagingService

internal class NoticeService : ExpoFirebaseMessagingService() {
  override fun onMessageReceived(remoteMessage: RemoteMessage) {
    val ring = remoteMessage.data["ring"]
    if (ring != null) {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) ToolCalls.ring(this, ring)
      return
    }
    if (appIsOpen() || !presented(remoteMessage.data)) super.onMessageReceived(remoteMessage)
  }

  private fun presented(data: Map<String, String>): Boolean {
    val push = ToolPush.of(data["title"], data["message"], data["body"])
    if (push != null) return present(this, push) || push.quiet
    return Notice.of(data)?.let { present(this, it) } ?: false
  }

  private fun appIsOpen() = ProcessLifecycleOwner.get().lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED)
}

internal fun present(context: Context, notice: Notice): Boolean {
  if (!QuestionNotice.canShow(context)) return false
  val asked = runCatching { notice.question(context) }.getOrNull() ?: return false
  QuestionNotice.ask(context, asked)
  return true
}

internal fun present(context: Context, push: ToolPush): Boolean {
  if (!canShowNotice(context, push.tool)) return false
  val notice = runCatching { ToolNoticeRoad.read(push) }.getOrNull() ?: return false
  ToolNoticeCard.show(context, notice)
  return true
}
