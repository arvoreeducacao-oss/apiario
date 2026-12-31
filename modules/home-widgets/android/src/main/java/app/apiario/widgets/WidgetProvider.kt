package app.apiario.widgets

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.os.Build
import android.os.Bundle
import android.util.SizeF
import android.widget.RemoteViews
import androidx.annotation.RequiresApi
import java.util.concurrent.Executors

internal abstract class WidgetProvider(private val kind: Kind) : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) = draw(context, ids)

  override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, options: Bundle) =
    draw(context, intArrayOf(id))

  override fun onDeleted(context: Context, ids: IntArray) = WidgetStore.forgetLooks(context, ids)

  override fun onRestored(context: Context, oldIds: IntArray, newIds: IntArray) {
    WidgetStore.moveLooks(context, oldIds, newIds)
    draw(context, newIds)
  }

  private fun draw(context: Context, ids: IntArray) {
    val pending = goAsync()
    Widgets.draw(context, kind, ids) { pending.finish() }
  }
}

private const val MAX_SIZES = 4

internal object Widgets {
  private val drawing = Executors.newSingleThreadExecutor()

  fun refresh(context: Context, kinds: List<Kind> = Kind.entries, done: () -> Unit = {}) {
    drawing.execute {
      kinds.forEach { kind -> drawAll(context, kind, placed(context, kind)) }
      done()
    }
  }

  fun draw(context: Context, kind: Kind, ids: IntArray, done: () -> Unit = {}) {
    drawing.execute {
      drawAll(context, kind, ids)
      done()
    }
  }

  fun placed(context: Context, kind: Kind): IntArray =
    AppWidgetManager.getInstance(context)?.getAppWidgetIds(kind.component(context)) ?: intArrayOf()

  fun scene(context: Context, kind: Kind, size: SizeF, look: Look, state: PhoneState, id: Int? = null): Scene = when (kind) {
    Kind.POLEN -> polenScene(context, size, look, state.polen, id)
    Kind.APPS -> appsScene(context, size, look, state)
    Kind.ASK -> askScene(context, size, look)
    Kind.RECORD -> recordScene(context, size, look, state)
    Kind.NOTICES -> noticesScene(context, size, look, state)
  }

  private fun drawAll(context: Context, kind: Kind, ids: IntArray) {
    val manager = AppWidgetManager.getInstance(context) ?: return
    val state = WidgetStore.state(context)
    for (id in ids) {
      val look = WidgetStore.look(context, kind, id)
      val views = views(manager.getAppWidgetOptions(id)) { size, sizes ->
        scene(context, kind, size, look, state, id).toRemoteViews(context, sizes)
      }
      manager.updateAppWidget(id, views)
    }
  }

  fun sizeOf(context: Context, id: Int): SizeF =
    sizes(AppWidgetManager.getInstance(context).getAppWidgetOptions(id)).minBy { it.width }

  private fun views(options: Bundle, paint: (SizeF, Int) -> RemoteViews): RemoteViews {
    val sizes = sizes(options)
    val draw = { size: SizeF -> paint(size, sizes.size) }
    return when {
      Build.VERSION.SDK_INT >= Build.VERSION_CODES.S -> RemoteViews(sizes.associateWith(draw))
      sizes.size == 1 -> draw(sizes.single())
      else -> RemoteViews(draw(sizes.maxBy { it.width }), draw(sizes.minBy { it.width }))
    }
  }

  private fun sizes(options: Bundle): List<SizeF> {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      val listed = listedSizes(options).filter { it.width > 0 && it.height > 0 }.distinct().take(MAX_SIZES)
      if (listed.isNotEmpty()) return listed
    }
    val length = { key: String, fallback: Int -> options.getInt(key).takeIf { it > 0 } ?: fallback }
    val minWidth = length(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 250)
    val minHeight = length(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 110)
    val maxWidth = length(AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH, minWidth)
    val maxHeight = length(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, minHeight)
    return listOf(SizeF(minWidth.toFloat(), maxHeight.toFloat()), SizeF(maxWidth.toFloat(), minHeight.toFloat())).distinct()
  }

  @RequiresApi(Build.VERSION_CODES.S)
  private fun listedSizes(options: Bundle): List<SizeF> =
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      options.getParcelableArrayList(AppWidgetManager.OPTION_APPWIDGET_SIZES, SizeF::class.java).orEmpty()
    } else {
      @Suppress("DEPRECATION")
      options.getParcelableArrayList<SizeF>(AppWidgetManager.OPTION_APPWIDGET_SIZES).orEmpty()
    }
}
