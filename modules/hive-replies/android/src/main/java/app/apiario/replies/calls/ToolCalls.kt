package app.apiario.replies.calls

import android.content.Context
import android.os.Build
import androidx.annotation.RequiresApi
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.Job
import kotlinx.coroutines.MainScope
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.launch
import kotlinx.coroutines.suspendCancellableCoroutine
import org.json.JSONException
import org.json.JSONObject
import kotlin.coroutines.resume

private const val FRESH_FOR_MS = 90_000L

internal enum class Placed(val value: String) {
  PLACED("placed"),
  BUSY("busy"),
}

@RequiresApi(Build.VERSION_CODES.UPSIDE_DOWN_CAKE)
internal object ToolCalls {
  private val scope: CoroutineScope = MainScope()
  private val current = MutableStateFlow<ToolCall?>(null)

  @OptIn(ExperimentalCoroutinesApi::class)
  val look: Flow<CallLook?> = current.flatMapLatest { it?.look ?: flowOf(null) }

  val status: Map<String, Any?>? get() = current.value?.look?.value?.toMap()

  private val running: ToolCall? get() = current.value?.takeUnless { it.look.value.isOver }

  fun ring(context: Context, ring: String) {
    val (tool, ticket, at) = try {
      JSONObject(ring).run { Triple(getString("tool"), getString("ticket"), getLong("at")) }
    } catch (_: JSONException) {
      return
    }
    if (System.currentTimeMillis() - at > FRESH_FOR_MS) return
    scope.launch {
      if (running == null) ToolCall.arriving(context.applicationContext, tool, ticket).also { current.value = it }.arrive()
    }
  }

  suspend fun place(
    context: Context,
    tool: String,
    id: String,
    title: String,
    subtitle: String,
    line: JSONObject,
  ): Placed = suspendCancellableCoroutine { answer ->
    if (running != null) {
      answer.resume(Placed.BUSY)
    } else {
      val before = current.value
      val call = ToolCall.placed(context.applicationContext, tool, id, title, subtitle, line)
      current.value = call
      call.place { isPlaced ->
        if (!isPlaced) current.value = before
        answer.resume(if (isPlaced) Placed.PLACED else Placed.BUSY)
      }
    }
  }

  fun watch(onChange: (CallLook?) -> Unit): Job = scope.launch { look.collect(onChange) }

  fun answer() = onRunning(ToolCall::answer)

  fun withoutMicrophone() = onRunning(ToolCall::withoutMicrophone)

  fun hangUp() = onRunning(ToolCall::hangUp)

  fun mute(muted: Boolean) = onRunning { it.mute(muted) }

  fun switchMicrophone() = onRunning { it.mute(!it.look.value.muted) }

  fun speaker(on: Boolean) = onRunning { it.speaker(on) }

  fun press(digits: String) = onRunning { it.press(digits) }

  fun send(message: JSONObject) = onRunning { it.send(message) }

  private fun onRunning(work: (ToolCall) -> Unit) {
    scope.launch { running?.let(work) }
  }
}
