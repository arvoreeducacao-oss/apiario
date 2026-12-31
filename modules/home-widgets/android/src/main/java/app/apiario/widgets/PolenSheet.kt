package app.apiario.widgets

import android.content.Context
import android.graphics.Canvas
import android.graphics.RectF
import android.text.Layout
import android.text.StaticLayout
import android.text.TextPaint
import android.text.TextUtils
import android.util.SizeF
import androidx.annotation.DrawableRes
import kotlin.math.max

internal const val BUTTON_TALL = 44f
private const val SMALL_BELOW = 220f
private const val LARGE_FROM = 200f

internal class PolenInk(
  @param:DrawableRes val backdrop: Int,
  val text: Long,
  val muted: Long,
  val line: Long,
  val track: Long,
  private val greys: List<Long>,
) {
  val mark = 0xFFFFC21A
  val buttonText = 0xFF1F1D18
  private val slices = listOf(mark, text) + greys

  fun slice(index: Int) = slices[index.coerceAtMost(slices.lastIndex)]

  companion object {
    val DAY = PolenInk(
      R.drawable.widget_polen_day,
      0xFF1F1D18,
      0xFF66635B,
      0xFFECEBE6,
      0xFFEFEEEA,
      listOf(0xFF83827F, 0xFFA9A9A5, 0xFFCDCDCA),
    )
    val NIGHT = PolenInk(
      R.drawable.widget_polen_night,
      0xFFF2F0E9,
      0xFFA8A49A,
      0xFF2A2823,
      0xFF3A3832,
      listOf(0xFF92908B, 0xFF6D6C67, 0xFF4B4A46),
    )
  }
}

internal class Block(
  val gap: Float,
  val least: Float,
  val sinks: Boolean = false,
  val stretch: (room: Float) -> Float = { 0f },
  val put: (top: Float, tall: Float) -> Unit,
)

internal class PolenSheet(context: Context, private val size: SizeF, val ink: PolenInk) {
  val pen = Pen(context)
  val small = size.width < SMALL_BELOW
  val roomy = !small && size.height >= LARGE_FROM
  var face = if (small) PolenSize.SMALL else PolenSize.MEDIUM
    private set
  val left = 16f
  val right = size.width - 16f
  val top = 14f
  val bottom = size.height - 14f
  val span = right - left

  private val strokes = mutableListOf<Canvas.() -> Unit>()
  private val targets = mutableListOf<Target>()
  private val spoken = mutableListOf<String>()

  fun draw(stroke: Canvas.() -> Unit) {
    strokes += stroke
  }

  fun say(vararg texts: String?) {
    texts.filterNotNullTo(spoken)
  }

  fun touch(target: Target) {
    targets += target
  }

  fun style(weight: Weight, points: Float, color: Long, digits: Boolean = false): TextPaint =
    pen.type(weight, points * pen.textScale, color).apply { if (digits) fontFeatureSettings = "tnum" }

  fun wrap(text: String, type: TextPaint, lines: Int, width: Float = span): StaticLayout =
    StaticLayout.Builder.obtain(text, 0, text.length, type, width.toInt())
      .setAlignment(Layout.Alignment.ALIGN_NORMAL)
      .setIncludePad(false)
      .setMaxLines(lines)
      .setEllipsize(TextUtils.TruncateAt.END)
      .build()

  fun place(text: StaticLayout, at: Float, x: Float = left) = draw {
    save()
    translate(x, at)
    text.draw(this)
    restore()
  }

  fun head(title: String, note: String? = null, offline: Boolean = false): Float {
    val named = style(Weight.SEMIBOLD, 13f, ink.muted)
    val noted = style(Weight.SEMIBOLD, 13f, ink.muted, digits = true)
    val tall = max(18f, named.tall())
    val middle = top + tall / 2
    val noteWide = note?.let { noted.measureText(it) } ?: 0f
    val gap = if (offline && note != null) 6f else 0f
    val aside = noteWide + gap + if (offline) 16f else 0f
    draw {
      pen.run {
        write(title, named, left, middle, span - if (aside > 0) aside + 8f else 0f)
        note?.let { write(it, noted, right, middle, side = Side.END) }
        if (offline) picture(R.drawable.widget_wifi_slash, right - noteWide - gap - 8f, middle, 16f, ink.muted)
      }
    }
    return top + tall
  }

  fun fill(from: Float, blocksOf: (PolenSize) -> List<Block>) {
    if (roomy) {
      face = PolenSize.LARGE
      if (blocksOf(face).needs() > bottom - from) face = PolenSize.MEDIUM
    }
    stack(from, blocksOf(face))
  }

  private fun stack(from: Float, blocks: List<Block>) {
    val kept = blocks.toMutableList()
    while (kept.size > 1 && kept.needs() > bottom - from) kept.removeAt(kept.lastIndex)
    var room = (bottom - from - kept.needs()).coerceAtLeast(0f)
    val talls = kept.map { block ->
      val more = block.stretch(room)
      room -= more
      block.least + more
    }
    val slack = room / kept.count { it.sinks }.coerceAtLeast(1)
    var y = from
    kept.zip(talls).forEach { (block, tall) ->
      y += block.gap + if (block.sinks) slack else 0f
      block.put(y, tall)
      y += tall
    }
  }

  fun drawButton(label: String, frame: RectF) {
    val type = style(Weight.BOLD, 14f, ink.buttonText)
    pen.squeeze(label, type, frame.width() - 24f, 0.8f)
    draw {
      pen.run {
        pill(frame, fill(ink.mark))
        write(label, type, frame.centerX(), frame.centerY(), frame.width() - 24f, Side.MIDDLE)
      }
    }
  }

  fun scene(asked: String) = Scene(
    size = size,
    backdrop = ink.backdrop,
    label = spoken.joinToString(". "),
    asked = asked,
    pieces = listOf(Piece(RectF(0f, 0f, size.width, size.height)) { strokes.forEach { stroke -> stroke(this) } }),
    targets = targets,
  )
}

private fun List<Block>.needs() = fold(0f) { total, block -> total + block.gap + block.least }

internal fun TextPaint.tall() = fontMetrics.run { descent - ascent }

internal fun Pen.squeeze(text: String, type: TextPaint, width: Float, least: Float) {
  val smallest = type.textSize * least
  if (!fit(text, type, width, smallest)) type.textSize = smallest
}
