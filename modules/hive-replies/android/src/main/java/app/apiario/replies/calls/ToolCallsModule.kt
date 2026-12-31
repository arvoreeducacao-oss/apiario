package app.apiario.replies.calls

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.content.ContextCompat
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.withContext
import org.json.JSONObject

class ToolCallsModule : Module() {
  private var watching: Job? = null
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("ToolCalls")

    Events("onToolCall")

    OnCreate {
      if (isSupported()) watching = ToolCalls.watch { sendEvent("onToolCall", mapOf("call" to it?.toMap())) }
    }

    OnDestroy { watching?.cancel() }

    Function("isSupported") { isSupported() }

    AsyncFunction("current") { if (isSupported()) ToolCalls.status else null }

    AsyncFunction("place") Coroutine { tool: String, id: String, title: String, subtitle: String, line: Map<String, Any?> ->
      place(tool, id, title, subtitle, line)
    }

    AsyncFunction("hangUp") { if (isSupported()) ToolCalls.hangUp() }

    AsyncFunction("mute") { muted: Boolean -> if (isSupported()) ToolCalls.mute(muted) }

    AsyncFunction("speaker") { on: Boolean -> if (isSupported()) ToolCalls.speaker(on) }

    AsyncFunction("press") { digits: String -> if (isSupported()) ToolCalls.press(digits) }

    AsyncFunction("send") { message: Map<String, Any?> ->
      if (isSupported()) ToolCalls.send(JSONObject(message))
    }
  }

  private suspend fun place(
    tool: String,
    id: String,
    title: String,
    subtitle: String,
    line: Map<String, Any?>,
  ): String =
    when {
      !isSupported() -> "failed"
      ContextCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED ->
        "microphone"
      else -> withContext(Dispatchers.Main.immediate) {
        ToolCalls.place(context, tool, id, title, subtitle, JSONObject(line)).value
      }
    }

  private fun isSupported() = Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE
}
