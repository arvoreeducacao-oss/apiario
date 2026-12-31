package app.apiario.widgets

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import org.json.JSONException
import org.json.JSONObject

class NoticeReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val notice = readNotice(intent) ?: return
    NoticeInbox.keep(context, notice)
    val pending = goAsync()
    Widgets.refresh(context, listOf(Kind.APPS, Kind.NOTICES)) { pending.finish() }
  }

  private fun readNotice(intent: Intent): KeptNotice? {
    val title = intent.getStringExtra("title") ?: return null
    val target = try {
      JSONObject(intent.getStringExtra("body") ?: return null)
    } catch (_: JSONException) {
      return null
    }
    val id = target.optString("id")
    val tool = target.optString("tool")
    val url = target.optString("url")
    if (id.isEmpty() || tool.isEmpty() || url.isEmpty() || target.optBoolean("quiet")) return null
    return KeptNotice(
      id = id,
      tool = tool,
      title = title,
      body = intent.getStringExtra("message").orEmpty(),
      url = url,
      at = System.currentTimeMillis(),
    )
  }
}
