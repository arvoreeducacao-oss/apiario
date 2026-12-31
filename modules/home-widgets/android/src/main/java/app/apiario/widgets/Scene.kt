package app.apiario.widgets

import android.app.PendingIntent
import android.content.Context
import android.content.res.Configuration
import android.content.res.Resources
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.RectF
import android.os.SystemClock
import android.util.SizeF
import android.util.TypedValue
import android.widget.RemoteViews
import androidx.annotation.DrawableRes
import androidx.core.content.ContextCompat
import kotlin.math.ceil
import kotlin.math.min
import kotlin.math.roundToInt

private const val MAX_BITMAP_BYTES = 9_000_000f
private const val SCREEN_BYTES = 6 * 0.85f
private const val SPACER_DENSITY = 40
private const val TARGET_DENSITY = 160

internal class Piece(val frame: RectF, val draw: Canvas.() -> Unit)

internal class Target(val frame: RectF, val label: String, val act: (Context) -> PendingIntent) {
  constructor(frame: RectF, label: String, asked: String) : this(frame, label, { context -> openIntent(context, asked) })
}

internal class Clock(val x: Float, val y: Float, val size: Float, val color: Long, val recording: Recording)

internal class Night(val scene: Scene, @param:DrawableRes val backdrop: Int)

internal class Scene(
  val size: SizeF,
  @param:DrawableRes val backdrop: Int,
  val label: String,
  val asked: String,
  val pieces: List<Piece>,
  val targets: List<Target> = emptyList(),
  val clock: Clock? = null,
) {
  var night: Night? = null

  fun toRemoteViews(context: Context, sizes: Int = 1): RemoteViews {
    val metrics = context.resources.displayMetrics
    val density = metrics.density
    val screen = SCREEN_BYTES * metrics.widthPixels * metrics.heightPixels
    val scale = drawingScale(density, min(MAX_BITMAP_BYTES, screen / sizes / if (night == null) 1 else 2))
    val root = RemoteViews(context.packageName, R.layout.widget_root)
    root.setInt(android.R.id.background, "setBackgroundResource", night?.backdrop ?: backdrop)
    root.setContentDescription(android.R.id.background, label)
    root.setOnClickPendingIntent(android.R.id.background, openIntent(context, asked))
    root.removeAllViews(R.id.widget_stage)
    root.addView(R.id.widget_stage, spacer(context, size.width, size.height))
    pieces.forEachIndexed { index, piece ->
      val dark = night?.scene?.pieces?.get(index)
      val layout = if (dark == null) R.layout.widget_piece else R.layout.widget_themed_piece
      root.addView(
        R.id.widget_stage,
        RemoteViews(context.packageName, layout).apply {
          setImageViewBitmap(if (dark == null) R.id.widget_image else R.id.widget_day, paint(piece, scale))
          dark?.let { setImageViewBitmap(R.id.widget_night, paint(it, scale)) }
          place(piece.frame, density)
        },
      )
    }
    clock?.let { root.addView(R.id.widget_stage, clockViews(context, it, density)) }
    for (target in targets) {
      root.addView(
        R.id.widget_stage,
        RemoteViews(context.packageName, R.layout.widget_target).apply {
          setImageViewBitmap(R.id.widget_target, blank(target.frame.width(), target.frame.height(), TARGET_DENSITY))
          setContentDescription(R.id.widget_target, target.label)
          setOnClickPendingIntent(R.id.widget_target, target.act(context))
          place(target.frame, density)
        },
      )
    }
    return root
  }

  fun toBitmap(context: Context, scale: Float): Bitmap {
    night?.takeIf { nightNow() }?.let { return it.scene.toBitmap(context, scale) }
    val bitmap = Bitmap.createBitmap(pixels(size.width, scale), pixels(size.height, scale), Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bitmap)
    if (backdrop != 0) {
      ContextCompat.getDrawable(context, backdrop)?.run {
        val density = context.resources.displayMetrics.density
        canvas.save()
        canvas.scale(scale / density, scale / density)
        setBounds(0, 0, pixels(size.width, density), pixels(size.height, density))
        draw(canvas)
        canvas.restore()
      }
    }
    canvas.scale(scale, scale)
    pieces.forEach { it.draw(canvas) }
    clock?.let { clock ->
      Pen(context).run {
        canvas.write(clockText(clock.recording), type(Weight.EXTRABOLD, clock.size, clock.color), clock.x, clock.y + clock.size * 0.6f)
      }
    }
    return bitmap
  }

  private fun drawingScale(density: Float, most: Float): Float {
    val area = pieces.sumOf { (it.frame.width() * it.frame.height()).toDouble() }.toFloat()
    val bytes = area * density * density * 4
    return if (bytes <= most) density else density * kotlin.math.sqrt(most / bytes)
  }

  private fun paint(piece: Piece, scale: Float): Bitmap {
    val bitmap = Bitmap.createBitmap(pixels(piece.frame.width(), scale), pixels(piece.frame.height(), scale), Bitmap.Config.ARGB_8888)
    Canvas(bitmap).apply {
      scale(scale, scale)
      translate(-piece.frame.left, -piece.frame.top)
      piece.draw(this)
    }
    return bitmap.apply { density = (scale * TARGET_DENSITY).roundToInt() }
  }
}

private fun nightNow() =
  Resources.getSystem().configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK == Configuration.UI_MODE_NIGHT_YES

internal fun clockText(recording: Recording): String {
  val running = recording.runningSince?.let { System.currentTimeMillis() - it } ?: 0
  val seconds = ((recording.recordedMs + running) / 1000).coerceAtLeast(0)
  val tail = "%02d:%02d".format(seconds / 60 % 60, seconds % 60)
  return if (seconds >= 3600) "${seconds / 3600}:$tail" else tail
}

private fun clockViews(context: Context, clock: Clock, density: Float) =
  RemoteViews(context.packageName, R.layout.widget_clock).apply {
    val running = clock.recording.runningSince
    val recorded = clock.recording.recordedMs + (running?.let { System.currentTimeMillis() - it } ?: 0)
    setChronometer(R.id.widget_clock, SystemClock.elapsedRealtime() - recorded, null, running != null)
    setTextColor(R.id.widget_clock, clock.color.toInt())
    setTextViewTextSize(R.id.widget_clock, TypedValue.COMPLEX_UNIT_DIP, clock.size)
    place(RectF(clock.x, clock.y, clock.x, clock.y), density)
  }

private fun RemoteViews.place(frame: RectF, density: Float) =
  setViewPadding(R.id.widget_frame, (frame.left * density).roundToInt(), (frame.top * density).roundToInt(), 0, 0)

private fun pixels(length: Float, scale: Float) = ceil(length * scale).toInt().coerceAtLeast(1)

private fun blank(width: Float, height: Float, density: Int): Bitmap {
  val scale = density / TARGET_DENSITY.toFloat()
  return Bitmap.createBitmap(pixels(width, scale), pixels(height, scale), Bitmap.Config.ALPHA_8).apply { this.density = density }
}

private fun spacer(context: Context, width: Float, height: Float) =
  RemoteViews(context.packageName, R.layout.widget_piece).apply {
    setImageViewBitmap(R.id.widget_image, blank(width, height, SPACER_DENSITY))
  }

internal fun shortest(size: SizeF) = min(size.width, size.height)
