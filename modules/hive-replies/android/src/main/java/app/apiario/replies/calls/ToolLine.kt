package app.apiario.replies.calls

import android.content.Context
import org.json.JSONObject

internal interface ToolLine {
  fun mute(muted: Boolean)

  fun press(digits: String) = Unit

  fun send(message: JSONObject) = Unit

  fun hangUp()
}

internal sealed interface LineNews {
  enum class End { HUNG_UP, UNANSWERED, FAILED }

  class Ringing(val sid: String?) : LineNews

  class Connected(val sid: String?) : LineNews

  data object Returning : LineNews

  data object Back : LineNews

  class Weak(val isWeak: Boolean) : LineNews

  class Shown(val shown: JSONObject) : LineNews

  class Closed(val end: End, val code: Int?) : LineNews
}

internal fun openLine(context: Context, line: JSONObject, muted: Boolean, onNews: (LineNews) -> Unit): ToolLine? {
  val token = line.optString("token").ifEmpty { return null }
  return when (line.optString("kind")) {
    "twilio" -> openTwilioLine(context, token, line.optJSONObject("params"), muted, onNews)
    "socket" -> SocketLine.open(line.optString("url"), token, muted, onNews)
    else -> null
  }
}
