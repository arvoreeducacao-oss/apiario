package app.apiario.share

import android.content.Context
import android.util.Base64
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class ShareInboxModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("ShareInbox")

    Function("waiting") { SharedInbox.waiting(context)?.toMap() }

    AsyncFunction("read") { id: String, file: Int, offset: Long, length: Int ->
      Base64.encodeToString(SharedInbox.read(context, id, file, offset, length), Base64.NO_WRAP)
    }

    Function("remove") { id: String -> SharedInbox.remove(context, id) }

    Function("keepTalks") { tool: String, told: List<Map<String, Any?>> ->
      val talks = told.mapNotNull { Talk.of(tool, it) }
      Talks.keep(context, tool, talks)
      if (talks.isEmpty()) Shortcuts.forget(context, tool) else Shortcuts.offerNewest(context, talks)
    }

    Function("offerTalk") { tool: String, id: String ->
      Talks.of(context, tool).find { it.id == id }?.let { Shortcuts.offer(context, it) }
    }

    Function("forgetTalks") {
      Talks.clear(context)
      Shortcuts.forget(context, null)
    }
  }
}
