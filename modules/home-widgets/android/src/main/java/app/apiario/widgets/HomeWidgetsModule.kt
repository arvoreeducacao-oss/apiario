package app.apiario.widgets

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.os.Build
import android.os.Bundle
import android.os.UserManager
import android.util.Base64
import android.util.SizeF
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import java.io.ByteArrayOutputStream

class NoticeRecord : Record {
  @Field val id: String = ""
  @Field val tool: String = ""
  @Field val title: String = ""
  @Field val body: String = ""
  @Field val url: String = ""
  @Field val at: Double = 0.0

  fun toNotice() = KeptNotice(id, tool, title, body, url, at.toLong())
}

class AppRecord : Record {
  @Field val home: List<String> = emptyList()
  @Field val noticesOn: Boolean = false
}

class RecordingRecord : Record {
  @Field val recordedMs: Double = 0.0
  @Field val runningSince: Double? = null

  internal fun toRecording() = Recording(recordedMs.toLong(), runningSince?.toLong())
}

class HomeWidgetsModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("HomeWidgets")

    Events("onAsk")

    OnCreate {
      Asked.onAsk = { sendEvent("onAsk") }
    }

    OnDestroy { Asked.onAsk = null }

    Function("notices") { NoticeInbox.read(context).map { it.toMap() } }

    Function("keepNotice") { notice: NoticeRecord ->
      NoticeInbox.keep(context, notice.toNotice())
      Widgets.refresh(context, listOf(Kind.APPS, Kind.NOTICES))
    }

    Function("removeNotices") { ids: List<String> ->
      if (NoticeInbox.remove(context, ids)) Widgets.refresh(context, listOf(Kind.APPS, Kind.NOTICES))
    }

    Function("takeAsked") { Asked.take() }

    Function("showApp") { app: AppRecord ->
      if (WidgetStore.saveApp(context, Tool.listOf(app.home), app.noticesOn)) {
        Widgets.refresh(context, listOf(Kind.APPS, Kind.NOTICES))
      }
    }

    Function("showRecording") { recording: RecordingRecord? ->
      val next = recording?.toRecording()
      if (WidgetStore.recording != next) {
        WidgetStore.recording = next
        Widgets.refresh(context, listOf(Kind.RECORD))
      }
    }

    Function("showSample") { contents: String? ->
      if (PolenShelf.show(context, contents)) Widgets.refresh(context, listOf(Kind.POLEN))
    }

    Function("widgetsLinked") { PolenShelf.sample(context) != null || PolenPhone.read(context)?.token != null }

    Function("widgetsKey") { PolenPhone.ready(context).key }

    Function("linkWidgets") { token: String, service: String ->
      PolenPhone.link(context, token, service)
      Polen.read(context)
    }

    AsyncFunction("unlinkWidgets") {
      PolenShelf.leave(context)
      Widgets.refresh(context, listOf(Kind.POLEN))
    }

    AsyncFunction("readWidgets") {
      val cards = (PolenShelf.read(context) as? PolenReading.Cards)?.cards.orEmpty()
      Widgets.refresh(context, listOf(Kind.POLEN))
      cards.map { mapOf("id" to it.id, "title" to it.title, "read" to (it.view != null)) }
    }

    Function("placed") {
      Kind.entries.flatMap { kind ->
        Widgets.placed(context, kind).map { id ->
          val size = Widgets.sizeOf(context, id)
          mapOf(
            "id" to id,
            "kind" to kind.id,
            "look" to WidgetStore.look(context, kind, id).toJson(),
            "width" to size.width.toDouble(),
            "height" to size.height.toDouble(),
          )
        }
      }
    }

    Function("saveLook") { id: Int, kind: String, look: String ->
      Kind.of(kind)?.let {
        WidgetStore.saveLook(context, id, Look.read(it, look))
        Widgets.draw(context, it, intArrayOf(id))
      }
    }

    Function("canAdd") {
      Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && AppWidgetManager.getInstance(context)?.isRequestPinAppWidgetSupported == true
    }

    Function("inWorkProfile") {
      Build.VERSION.SDK_INT >= Build.VERSION_CODES.R && context.getSystemService(UserManager::class.java).isManagedProfile
    }

    Function("add") { kind: String, look: String -> Kind.of(kind)?.let { add(it, look) } ?: false }

    AsyncFunction("preview") { kind: String, look: String, width: Double, height: Double ->
      val known = Kind.of(kind) ?: return@AsyncFunction null
      val scene = Widgets.scene(context, known, SizeF(width.toFloat(), height.toFloat()), Look.read(known, look), WidgetStore.state(context))
      val bytes = ByteArrayOutputStream()
      scene.toBitmap(context, context.resources.displayMetrics.density.coerceAtMost(3f)).compress(Bitmap.CompressFormat.PNG, 100, bytes)
      "data:image/png;base64,${Base64.encodeToString(bytes.toByteArray(), Base64.NO_WRAP)}"
    }
  }

  private fun add(kind: Kind, look: String): Boolean {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return false
    val mutable = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) PendingIntent.FLAG_MUTABLE else 0
    val pinned = PendingIntent.getBroadcast(
      context,
      kind.ordinal,
      Intent(context, PinnedReceiver::class.java).putExtra(PinnedReceiver.KIND, kind.id).putExtra(PinnedReceiver.LOOK, look),
      PendingIntent.FLAG_UPDATE_CURRENT or mutable,
    )
    val size = if (kind == Kind.RECORD) SizeF(170f, 170f) else SizeF(350f, if (kind == Kind.ASK) 72f else 180f)
    val shown = Widgets.scene(context, kind, size, Look.read(kind, look), WidgetStore.state(context)).toRemoteViews(context)
    val extras = Bundle().apply { putParcelable(AppWidgetManager.EXTRA_APPWIDGET_PREVIEW, shown) }
    return AppWidgetManager.getInstance(context).requestPinAppWidget(kind.component(context), extras, pinned)
  }
}
