package app.apiario.widgets

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.Context
import android.content.Intent
import android.os.SystemClock
import java.util.concurrent.Executors

private const val READ = "${BuildConfig.WIDGET_PACKAGE}.READ"
private val KIND = listOf(Kind.POLEN)

internal abstract class PolenProvider : WidgetProvider(Kind.POLEN) {
  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action != READ) return super.onReceive(context, intent)
    val pending = goAsync()
    Polen.read(context) { pending.finish() }
  }

  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    clock(context).setInexactRepeating(
      AlarmManager.ELAPSED_REALTIME,
      SystemClock.elapsedRealtime() + AlarmManager.INTERVAL_FIFTEEN_MINUTES,
      AlarmManager.INTERVAL_FIFTEEN_MINUTES,
      turn(context),
    )
    val pending = goAsync()
    Widgets.draw(context, Kind.POLEN, ids) { Polen.read(context) { pending.finish() } }
  }

  override fun onDisabled(context: Context) = clock(context).cancel(turn(context))

  private fun clock(context: Context) = context.getSystemService(AlarmManager::class.java)

  companion object {
    fun turn(context: Context): PendingIntent = PendingIntent.getBroadcast(
      context,
      0,
      Intent(READ).setComponent(Kind.POLEN.component(context)),
      PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )
  }
}

internal object Polen {
  private val reading = Executors.newSingleThreadExecutor()

  fun read(context: Context, done: () -> Unit = {}) {
    reading.execute {
      PolenShelf.read(context)
      Widgets.refresh(context, KIND, done)
    }
  }
}
