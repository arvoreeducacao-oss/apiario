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
  }
}
