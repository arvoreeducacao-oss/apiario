package app.apiario.dictation

import android.content.Context
import android.graphics.Canvas
import android.graphics.Paint
import android.view.View

private const val BARS = 12
private const val SHARE_OF_BAR = 0.5f
private const val SHARE_OF_REST = 0.14f

class Waves(context: Context, ink: Int, private val wide: Int, private val tall: Int) : View(context) {
  private val levels = ArrayDeque(List(BARS) { 0f })
  private val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = ink }

  init {
    importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO
  }

  fun hear(level: Float) {
    levels.removeFirst()
    levels.addLast(level)
    invalidate()
  }

  override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
    setMeasuredDimension(wide, tall)
  }

  override fun onDraw(canvas: Canvas) {
    val step = width / (BARS - 1 + SHARE_OF_BAR)
    val bar = step * SHARE_OF_BAR
    val rest = height * SHARE_OF_REST
    levels.forEachIndexed { index, level ->
      val long = rest + (height - rest) * level
      val top = (height - long) / 2
      canvas.drawRoundRect(index * step, top, index * step + bar, top + long, bar / 2, bar / 2, paint)
    }
  }
}
