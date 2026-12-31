package app.apiario.replies

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Typeface
import androidx.core.graphics.createBitmap

private const val SIDE = 192
private const val GROUND = 0xFF243841.toInt()
private const val INK = 0xFFFFF9F4.toInt()

internal object ToolNoticeFace {
  fun of(notice: ToolNotice): Bitmap? {
    val written = initials(notice.title)
    if (!notice.person || written.isEmpty()) return null
    val face = createBitmap(SIDE, SIDE)
    val canvas = Canvas(face)
    val middle = SIDE / 2f
    canvas.drawCircle(middle, middle, middle, Paint(Paint.ANTI_ALIAS_FLAG).apply { color = GROUND })
    val letters = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = INK
      textAlign = Paint.Align.CENTER
      textSize = SIDE * 0.4f
      typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
    }
    canvas.drawText(written, middle, middle - (letters.ascent() + letters.descent()) / 2, letters)
    return face
  }

  private fun initials(name: String): String {
    val first = name.split(" ").mapNotNull(String::firstOrNull).filter(Char::isLetter)
    return listOfNotNull(first.firstOrNull(), first.drop(1).lastOrNull()).joinToString("").uppercase()
  }
}
