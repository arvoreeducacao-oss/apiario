package app.apiario.widgets

import android.content.Context
import android.graphics.Canvas
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.Typeface
import android.text.TextPaint
import android.text.TextUtils
import androidx.annotation.DrawableRes
import androidx.core.content.ContextCompat
import kotlin.math.min

internal const val TEXT = 0xFFFFF9F4
internal const val TEXT_MUTED = 0xB8FFF9F4
internal const val HAIRLINE = 0x24FFFFFFL
internal const val INK = 0xFF1B120C
internal const val HONEY_TOP = 0xFFFFA867
internal const val HONEY_BOTTOM = 0xFFEE7A30

internal enum class Weight(val file: String) {
  REGULAR("fonts/Figtree_400Regular.ttf"),
  MEDIUM("fonts/Figtree_500Medium.ttf"),
  SEMIBOLD("fonts/Figtree_600SemiBold.ttf"),
  BOLD("fonts/Figtree_700Bold.ttf"),
  EXTRABOLD("fonts/Figtree_800ExtraBold.ttf"),
}

private val typefaces = mutableMapOf<Weight, Typeface>()

private fun typeface(context: Context, weight: Weight): Typeface = synchronized(typefaces) {
  typefaces.getOrPut(weight) {
    try {
      Typeface.createFromAsset(context.assets, weight.file)
    } catch (_: RuntimeException) {
      if (weight <= Weight.MEDIUM) Typeface.DEFAULT else Typeface.DEFAULT_BOLD
    }
  }
}

internal enum class Side { START, MIDDLE, END }

internal class Pen(private val context: Context) {
  val textScale = context.resources.configuration.fontScale.coerceIn(0.9f, 1.3f)

  fun fill(color: Long) = Paint(Paint.ANTI_ALIAS_FLAG).apply { this.color = color.toInt() }

  fun stroke(color: Long, width: Float) = fill(color).apply {
    style = Paint.Style.STROKE
    strokeWidth = width
  }

  fun shade(top: Long, bottom: Long, frame: RectF) = Paint(Paint.ANTI_ALIAS_FLAG).apply {
    shader = LinearGradient(
      frame.left + frame.width() * 0.2f,
      frame.top,
      frame.left + frame.width() * 0.6f,
      frame.bottom,
      top.toInt(),
      bottom.toInt(),
      Shader.TileMode.CLAMP,
    )
  }

  fun type(weight: Weight, size: Float, color: Long) = TextPaint(Paint.ANTI_ALIAS_FLAG or Paint.SUBPIXEL_TEXT_FLAG).apply {
    typeface = typeface(context, weight)
    textSize = size
    this.color = color.toInt()
  }

  fun fit(text: String, type: TextPaint, width: Float, smallest: Float): Boolean {
    val wide = type.measureText(text)
    if (wide > width) type.textSize *= width / wide
    return type.textSize >= smallest
  }

  fun pick(texts: List<String>, type: TextPaint, width: Float, smallest: Float): String? {
    val size = type.textSize
    return texts.firstOrNull { text ->
      type.textSize = size
      fit(text, type, width, smallest)
    }
  }

  fun Canvas.write(text: String, type: TextPaint, x: Float, middle: Float, width: Float = Float.MAX_VALUE, side: Side = Side.START) {
    val line = if (width == Float.MAX_VALUE) text else TextUtils.ellipsize(text, type, width, TextUtils.TruncateAt.END).toString()
    type.textAlign = when (side) {
      Side.START -> Paint.Align.LEFT
      Side.MIDDLE -> Paint.Align.CENTER
      Side.END -> Paint.Align.RIGHT
    }
    val metrics = type.fontMetrics
    drawText(line, x, middle - (metrics.ascent + metrics.descent) / 2, type)
  }

  fun Canvas.picture(@DrawableRes id: Int, centerX: Float, centerY: Float, size: Float, tint: Long? = null) {
    val drawable = ContextCompat.getDrawable(context, id)?.mutate() ?: return
    tint?.let { drawable.setTint(it.toInt()) }
    val fine = 16
    val scale = size / maxOf(drawable.intrinsicWidth, drawable.intrinsicHeight)
    val halfWidth = (drawable.intrinsicWidth * scale * fine / 2).toInt()
    val halfHeight = (drawable.intrinsicHeight * scale * fine / 2).toInt()
    save()
    translate(centerX, centerY)
    scale(1f / fine, 1f / fine)
    drawable.setBounds(-halfWidth, -halfHeight, halfWidth, halfHeight)
    drawable.draw(this)
    restore()
  }

  fun Canvas.logo(tool: Tool, centerX: Float, centerY: Float, size: Float) = picture(tool.logo, centerX, centerY, size)

  fun Canvas.tile(tool: Tool, centerX: Float, centerY: Float, size: Float) {
    val box = RectF(centerX - size / 2, centerY - size / 2, centerX + size / 2, centerY + size / 2)
    tool.tile?.let {
      drawRoundRect(box, size * 0.26f, size * 0.26f, fill(it))
      drawRoundRect(box, size * 0.26f, size * 0.26f, stroke(HAIRLINE, 0.75f))
    }
    logo(tool, centerX, centerY, if (tool.tile == null) size else size * 0.68f)
  }

  fun Canvas.pill(frame: RectF, paint: Paint) {
    val radius = min(frame.width(), frame.height()) / 2
    drawRoundRect(frame, radius, radius, paint)
  }
}
