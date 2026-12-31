package app.apiario.replies

import android.content.Context
import androidx.core.net.toUri
import app.apiario.widgets.NoticeInbox
import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject

internal class Notice(val id: String, val host: String, val seat: String) {
  fun question(context: Context): AskedQuestion? {
    val identity = IdentityStore.read(context)?.takeIf { it.host == host } ?: return null
    val device = HiveDevice(identity)
    val chat = device.seat(seat)
    val call = Question.callOf(id)
    val question = when {
      call != null -> device.line(chat, id, call)
      Question.isAlert(id) -> device.lastBuzz(chat, id)
      else -> device.openQuestion(chat)
    } ?: return null
    return AskedQuestion(this, chat.title, question)
  }

  companion object {
    fun of(id: String, url: String): Notice? {
      val page = url.toUri()
      val host = page.host ?: return null
      val seat = if (page.isHierarchical) page.getQueryParameter("open") else null
      return if (id.isEmpty() || seat.isNullOrEmpty()) null else Notice(id, host, seat)
    }

    fun of(data: Map<String, String>): Notice? =
      try {
        val target = JSONObject(data["body"].orEmpty())
        if (target.optString("tool") == "hive") of(target.optString("id"), target.optString("url")) else null
      } catch (_: JSONException) {
        null
      }
  }
}

internal class AskedQuestion(val notice: Notice, val chat: String, val question: Question) {
  fun toJson(): String =
    JSONObject()
      .put("notice", notice.id)
      .put("host", notice.host)
      .put("seat", notice.seat)
      .put("chat", chat)
      .put("question", question.id)
      .put("text", question.text)
      .put("options", JSONArray(question.options))
      .toString()

  fun forget(context: Context) = NoticeInbox.forget(context, notice.id)

  companion object {
    fun fromJson(text: String): AskedQuestion =
      JSONObject(text).run {
        val options = getJSONArray("options")
        AskedQuestion(
          Notice(getString("notice"), getString("host"), getString("seat")),
          getString("chat"),
          Question(
            id = getString("question"),
            text = getString("text"),
            options = (0 until options.length()).map(options::getString),
            answerable = true,
          ),
        )
      }
  }
}
