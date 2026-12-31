package app.apiario.replies.calls

import android.telecom.DisconnectCause
import org.json.JSONArray
import org.json.JSONObject

internal enum class CallState(val value: String) {
  ARRIVING("arriving"),
  CONNECTING("connecting"),
  RINGING("ringing"),
  ANSWERED("answered"),
  RETURNING("returning"),
  ENDED("ended"),
}

internal enum class CallEnd(val value: String, val cause: Int) {
  HUNG_UP("hungUp", DisconnectCause.REMOTE),
  DECLINED("declined", DisconnectCause.REJECTED),
  NO_ANSWER("noAnswer", DisconnectCause.MISSED),
  TAKEN("taken", DisconnectCause.REMOTE),
  GONE("gone", DisconnectCause.REMOTE),
  MICROPHONE("microphone", DisconnectCause.LOCAL),
  FAILED("failed", DisconnectCause.REMOTE),
}

internal data class CallLook(
  val id: String,
  val tool: String,
  val title: String,
  val subtitle: String,
  val arrived: Boolean,
  val state: CallState,
  val url: String? = null,
  val sid: String? = null,
  val startedAt: Long? = null,
  val endedAt: Long? = null,
  val muted: Boolean = false,
  val speaker: Boolean = false,
  val weak: Boolean = false,
  val ended: CallEnd? = null,
  val code: Int? = null,
  val shown: JSONObject? = null,
) {
  val isOver: Boolean get() = state == CallState.ENDED
  val name: String get() = title.ifEmpty { "Ligação" }

  fun toMap(): Map<String, Any?> =
    mapOf(
      "id" to id,
      "tool" to tool,
      "title" to title,
      "subtitle" to subtitle,
      "arrived" to arrived,
      "state" to state.value,
      "url" to url,
      "callSid" to sid,
      "startedAt" to startedAt?.toDouble(),
      "endedAt" to endedAt?.toDouble(),
      "muted" to muted,
      "speaker" to (speaker && !isOver),
      "weak" to weak,
      "ended" to ended?.value,
      "code" to code,
      "shown" to shown?.toMap(),
    ).filterValues { it != null }
}

private fun JSONObject.toMap(): Map<String, Any?> = keys().asSequence().associateWith { plain(get(it)) }

private fun plain(value: Any?): Any? =
  when (value) {
    JSONObject.NULL -> null
    is JSONObject -> value.toMap()
    is JSONArray -> (0 until value.length()).map { plain(value.get(it)) }
    is Long -> value.toDouble()
    else -> value
  }
