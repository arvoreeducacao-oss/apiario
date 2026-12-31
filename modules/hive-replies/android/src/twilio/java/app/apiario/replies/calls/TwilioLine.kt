package app.apiario.replies.calls

import android.content.Context
import com.twilio.voice.Call
import com.twilio.voice.CallException
import com.twilio.voice.ConnectOptions
import com.twilio.voice.Voice
import org.json.JSONObject

private val UNANSWERED = setOf(31404, 31480, 31486, 31603)
private val WEAK_SIGNALS = setOf(
  Call.CallQualityWarning.WARN_HIGH_RTT,
  Call.CallQualityWarning.WARN_HIGH_JITTER,
  Call.CallQualityWarning.WARN_HIGH_PACKET_LOSS,
  Call.CallQualityWarning.WARN_LOW_MOS,
)

internal fun openTwilioLine(
  context: Context,
  token: String,
  params: JSONObject?,
  muted: Boolean,
  onNews: (LineNews) -> Unit,
): ToolLine? = TwilioLine(context, token, params, muted, onNews)

private class TwilioLine(
  context: Context,
  token: String,
  params: JSONObject?,
  private var muted: Boolean,
  private val onNews: (LineNews) -> Unit,
) : ToolLine, Call.Listener {
  private var connected = false
  private val call: Call = Voice.connect(context, ConnectOptions.Builder(token).params(textsOf(params)).build(), this)

  init {
    call.mute(muted)
  }

  override fun mute(muted: Boolean) {
    this.muted = muted
    call.mute(muted)
  }

  override fun press(digits: String) = call.sendDigits(digits)

  override fun hangUp() = call.disconnect()

  override fun onRinging(call: Call) = onNews(LineNews.Ringing(call.sid))

  override fun onConnected(call: Call) {
    connected = true
    call.mute(muted)
    onNews(LineNews.Connected(call.sid))
  }

  override fun onReconnecting(call: Call, problem: CallException) = onNews(LineNews.Returning)

  override fun onReconnected(call: Call) = onNews(LineNews.Back)

  override fun onCallQualityWarningsChanged(
    call: Call,
    current: MutableSet<Call.CallQualityWarning>,
    previous: MutableSet<Call.CallQualityWarning>,
  ) = onNews(LineNews.Weak(current.any(WEAK_SIGNALS::contains)))

  override fun onConnectFailure(call: Call, problem: CallException) = close(problem)

  override fun onDisconnected(call: Call, problem: CallException?) = close(problem)

  private fun close(problem: CallException?) {
    val end = when {
      connected -> LineNews.End.HUNG_UP
      isUnanswered(problem) -> LineNews.End.UNANSWERED
      else -> LineNews.End.FAILED
    }
    onNews(LineNews.Closed(end, problem?.errorCode))
  }

  private fun isUnanswered(problem: CallException?): Boolean =
    when (problem?.errorCode) {
      null -> true
      CallException.EXCEPTION_CONNECTION_ERROR ->
        listOf(problem.message, problem.explanation).any { it.orEmpty().contains("HANGUP") }
      else -> problem.errorCode in UNANSWERED
    }

  private companion object {
    fun textsOf(params: JSONObject?): Map<String, String> =
      params?.keys()?.asSequence()?.associateWith { params.optString(it) }.orEmpty()
  }
}
