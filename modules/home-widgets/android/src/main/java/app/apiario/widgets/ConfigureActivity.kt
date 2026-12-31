package app.apiario.widgets

import android.appwidget.AppWidgetManager
import android.content.Intent
import android.os.Bundle

internal class ConfigureActivity : DoorActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    val id = intent?.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID)
      ?: AppWidgetManager.INVALID_APPWIDGET_ID
    val known = Kind.entries.any { id in Widgets.placed(this, it) }
    setResult(RESULT_OK, Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id))
    pass(if (known) "configure/$id" else null)
  }
}
