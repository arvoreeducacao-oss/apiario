package app.apiario.replies.calls

import android.content.Context
import android.os.Build
import android.telecom.DisconnectCause
import androidx.annotation.RequiresApi
import kotlinx.coroutines.Job
import kotlinx.coroutines.MainScope
import kotlinx.coroutines.cancel
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import org.json.JSONObject

private const val RINGS_FOR_MS = 90_000L
private const val LOOKS_EVERY_MS = 2000L

@RequiresApi(Build.VERSION_CODES.UPSIDE_DOWN_CAKE)
internal class ToolCall private constructor(
  private val context: Context,
  look: CallLook,
  private val ticket: String?,
  private var given: JSONObject?,
) : DeskCall {
  private val scope = MainScope()
  private val desk = CallDesk(context, this)
  private val changing = MutableStateFlow(look)
  private var line: ToolLine? = null
  private var ringing: Job? = null

  val look: StateFlow<CallLook> = changing.asStateFlow()
  val isRinging: Boolean get() = state == CallState.ARRIVING

  private val state: CallState get() = changing.value.state

  fun arrive() {
    showNotice()
    desk.open(changing.value.name, arriving = true) { isOpen ->
      if (!isOpen) end(CallEnd.NO_ANSWER) else if (!isRinging) desk.answer {}
    }
    ringing = scope.launch {
      launch {
        delay(RINGS_FOR_MS)
        end(CallEnd.NO_ANSWER)
      }
      while (isRinging) {
        learn(RingRoad.look(ticket.orEmpty()))
        delay(LOOKS_EVERY_MS)
      }
    }
  }

  fun place(onPlace: (Boolean) -> Unit) {
    showNotice()
    desk.open(changing.value.name, arriving = false) { isOpen ->
      if (isOpen) given?.let(::connect) else end(CallEnd.FAILED)
      onPlace(isOpen)
    }
  }

  fun answer() {
    if (!isRinging) return
    desk.answer {}
    answered()
  }

  fun hangUp() = end(if (isRinging) CallEnd.DECLINED else CallEnd.HUNG_UP, byPerson = true)

  fun withoutMicrophone() = end(CallEnd.MICROPHONE)

  fun mute(muted: Boolean) {
    changing.update { it.copy(muted = muted) }
    line?.mute(muted)
  }

  fun speaker(on: Boolean) = desk.speaker(on)

  fun press(digits: String) {
    line?.press(digits)
  }

  fun send(message: JSONObject) {
    line?.send(message)
  }

  override fun answered() {
    if (!isRinging) return
    ringing?.cancel()
    changing.update { it.copy(state = CallState.CONNECTING) }
    scope.launch {
      when (val answer = RingRoad.answer(ticket.orEmpty())) {
        is Answer.Line -> connect(answer.line)
        Answer.Taken -> end(CallEnd.TAKEN)
        Answer.Unreachable -> end(CallEnd.FAILED)
      }
    }
  }

  override fun closedByPerson() = hangUp()

  override fun muted(on: Boolean) = mute(on)

  override fun routed(onSpeaker: Boolean) = changing.update { it.copy(speaker = onSpeaker) }

  private fun showNotice() {
    scope.launch {
      changing.map { it.copy(weak = false, speaker = false, shown = null) }.distinctUntilChanged().collect {
        if (!it.isOver) CallNotice.show(context, it)
      }
    }
  }

  private fun learn(look: Look) {
    if (!isRinging) return
    when (look) {
      Look.Unreachable -> Unit
      Look.Over -> end(CallEnd.GONE)
      is Look.Ring -> {
        val (id, title, subtitle, url) = with(look.ring) { listOf(id, title, subtitle, url) }
        changing.update { it.copy(id = id, title = title, subtitle = subtitle, url = url) }
        look.ring.over?.let { end(if (it == "answered") CallEnd.TAKEN else CallEnd.GONE) }
      }
    }
  }

  private fun connect(line: JSONObject) {
    given = null
    if (state == CallState.ENDED) return
    this.line = runCatching { openLine(context, line, changing.value.muted, ::hear) }.getOrNull()
    if (this.line == null) end(CallEnd.FAILED)
  }

  private fun hear(news: LineNews) {
    if (state == CallState.ENDED) return
    when (news) {
      is LineNews.Ringing -> changing.update {
        it.copy(sid = news.sid, state = if (it.arrived) it.state else CallState.RINGING)
      }
      is LineNews.Connected -> {
        changing.update {
          it.copy(sid = news.sid, startedAt = System.currentTimeMillis(), state = CallState.ANSWERED)
        }
        if (ticket == null) desk.connected()
      }
      LineNews.Returning -> changing.update { it.copy(state = CallState.RETURNING) }
      LineNews.Back -> changing.update { it.copy(state = CallState.ANSWERED) }
      is LineNews.Weak -> changing.update { it.copy(weak = news.isWeak) }
      is LineNews.Shown -> changing.update { it.copy(shown = news.shown) }
      is LineNews.Closed -> {
        changing.update { it.copy(code = news.code) }
        end(endOf(news.end))
      }
    }
  }

  private fun endOf(end: LineNews.End): CallEnd =
    when (end) {
      LineNews.End.HUNG_UP -> CallEnd.HUNG_UP
      LineNews.End.UNANSWERED -> if (ticket == null) CallEnd.NO_ANSWER else CallEnd.TAKEN
      LineNews.End.FAILED -> CallEnd.FAILED
    }

  private fun end(ended: CallEnd, byPerson: Boolean = false) {
    if (state == CallState.ENDED) return
    given = null
    changing.update { it.copy(state = CallState.ENDED, ended = ended, endedAt = System.currentTimeMillis()) }
    line?.hangUp()
    line = null
    desk.close(if (byPerson && ended == CallEnd.HUNG_UP) DisconnectCause.LOCAL else ended.cause)
    CallNotice.leave(context)
    scope.cancel()
  }

  companion object {
    fun arriving(context: Context, tool: String, ticket: String): ToolCall =
      ToolCall(context, CallLook("", tool, "", "", arrived = true, state = CallState.ARRIVING), ticket, null)

    fun placed(context: Context, tool: String, id: String, title: String, subtitle: String, line: JSONObject): ToolCall =
      ToolCall(context, CallLook(id, tool, title, subtitle, arrived = false, state = CallState.CONNECTING), null, line)
  }
}
