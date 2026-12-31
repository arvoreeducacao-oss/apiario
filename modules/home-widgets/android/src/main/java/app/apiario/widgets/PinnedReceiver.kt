package app.apiario.widgets

import android.appwidget.AppWidgetManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

internal class PinnedReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val kind = Kind.of(intent.getStringExtra(KIND)) ?: return
    val id = intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID)
    if (id == AppWidgetManager.INVALID_APPWIDGET_ID) return
    WidgetStore.saveLook(context, id, Look.read(kind, intent.getStringExtra(LOOK)))
    val pending = goAsync()
    Widgets.draw(context, kind, intArrayOf(id)) { pending.finish() }
  }

  companion object {
    const val KIND = "kind"
    const val LOOK = "look"
  }
}
