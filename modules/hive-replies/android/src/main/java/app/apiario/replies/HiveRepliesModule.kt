package app.apiario.replies

import android.content.Context
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record

private const val DEVICE_NAME = "Apiário"

class HiveNoticeRecord : Record {
  @Field val id: String = ""
  @Field val url: String = ""
}

class ToolNoticeRecord : Record {
  @Field val title: String = ""
  @Field val message: String = ""
  @Field val body: String = ""
}

class HiveRepliesModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("HiveReplies")

    Function("known") {
      IdentityStore.read(context)?.let { mapOf("host" to it.host, "audience" to it.audience) }
    }

    AsyncFunction("pair") { host: String, code: String ->
      val identity = HiveDevice.pair(host, code, DEVICE_NAME)
      leave()
      IdentityStore.save(context, identity)
    }

    AsyncFunction("leave") { leave() }

    AsyncFunction("show") { notice: HiveNoticeRecord ->
      Notice.of(notice.id, notice.url)?.let { present(context, it) } ?: false
    }

    AsyncFunction("showTool") { notice: ToolNoticeRecord ->
      ToolPush.of(notice.title, notice.message, notice.body)?.let { present(context, it) } ?: false
    }

    Function("dismiss") { ids: List<String> ->
      ids.forEach { QuestionNotice.dismiss(context, it) }
      ToolNoticeCard.dismiss(context, ids)
    }
  }

  private fun leave() {
    val identity = IdentityStore.read(context) ?: return
    IdentityStore.clear(context)
    runCatching { HiveDevice(identity).leave() }
  }
}
