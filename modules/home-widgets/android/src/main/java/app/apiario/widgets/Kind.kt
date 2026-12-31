package app.apiario.widgets

import android.content.ComponentName
import android.content.Context

internal enum class Kind(val id: String, private val provider: String) {
  POLEN("polen", "PolenWidget"),
  APPS("apps", "AppsWidget"),
  ASK("ask", "AskWidget"),
  RECORD("record", "RecordWidget"),
  NOTICES("notices", "NoticesWidget");

  fun component(context: Context) = ComponentName(context, "${BuildConfig.WIDGET_PACKAGE}.$provider")

  val defaultLook: Look
    get() = Look(backdrop = if (this == APPS || this == NOTICES) Backdrop.AURORA else Backdrop.TOOL)

  companion object {
    fun of(id: String?): Kind? = entries.find { it.id == id }
  }
}
