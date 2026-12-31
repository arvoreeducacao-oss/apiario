package app.apiario.widgets

import android.content.Context
import android.graphics.Canvas
import android.graphics.RectF
import android.util.SizeF
import kotlin.math.min

private const val RECORD = "Gravar reunião"
private const val RED = 0xFFF0382E

internal fun recordScene(context: Context, size: SizeF, look: Look, state: PhoneState): Scene {
  val pen = Pen(context)
  val recording = state.recording
  val ink = if (look.backdrop == Backdrop.TOOL) Tool.ZUMZUM.ink else TEXT
  val square = size.width >= 120 && size.height >= 120
  val bar = !square && size.width >= 150
  val headed = square && size.height >= 160
  val wordsTop = size.height - if (recording == null) 42f else 62f
  val button = RectF()
  when {
    square -> {
      val top = if (headed) 46f else 14f
      val side = min((wordsTop - top) * 0.86f, 84f)
      button.around(20f + side / 2, (top + wordsTop) / 2, side)
    }
    bar -> min(size.height - 20f, 56f).let { button.around(14f + it / 2, size.height / 2, it) }
    else -> button.around(size.width / 2, size.height / 2, min(shortest(size) - 14f, 72f))
  }
  val title = when {
    recording == null -> RECORD
    recording.runningSince == null -> "Pausada"
    else -> "Gravando"
  }
  val wordsX = if (bar) button.right + 12f else 20f
  val wordsY = when {
    square -> wordsTop + 14f
    recording == null -> size.height / 2
    else -> size.height / 2 - 10f
  }
  val clock = recording?.takeIf { square || bar }?.let {
    if (square) Clock(wordsX, wordsTop + 25f, 19f, ink, it) else Clock(wordsX, size.height / 2 + 2f, 15f, ink, it)
  }
  val branded = bar && size.width >= 240
  return Scene(
    size = size,
    backdrop = look.backdrop.drawable(Kind.RECORD),
    label = if (recording == null) RECORD else "Abrir a gravação. $title há ${clockText(recording)}",
    asked = if (recording == null) "record/start" else "record/open",
    pieces = listOf(
      Piece(RectF(0f, 0f, size.width, size.height)) {
        if (headed) brand(pen, look, 32f, 28f, 26f)
        if (branded) brand(pen, look, size.width - 34f, size.height / 2, 30f)
        recordButton(pen, button, recording)
        if (square || bar) {
          pen.run {
            val type = type(if (square) Weight.EXTRABOLD else Weight.SEMIBOLD, 17f * textScale, ink)
            val room = size.width - wordsX - if (branded) 62f else 14f
            pick(listOf(title, "Gravar"), type, room, 13f)?.let { write(it, type, wordsX, wordsY) }
          }
        }
      },
    ),
    clock = clock,
  )
}

private fun RectF.around(centerX: Float, centerY: Float, side: Float) = apply {
  set(centerX - side / 2, centerY - side / 2, centerX + side / 2, centerY + side / 2)
}

private fun Canvas.brand(pen: Pen, look: Look, x: Float, y: Float, size: Float) = pen.run {
  if (look.backdrop == Backdrop.TOOL) logo(Tool.ZUMZUM, x, y, size) else tile(Tool.ZUMZUM, x, y, size)
}

private fun Canvas.recordButton(pen: Pen, frame: RectF, recording: Recording?) = pen.run {
  val radius = frame.width() / 2
  drawCircle(frame.centerX(), frame.centerY(), radius, fill(0x47F0382EL))
  drawCircle(frame.centerX(), frame.centerY(), radius * 0.82f, fill(RED))
  when {
    recording == null -> drawCircle(frame.centerX(), frame.centerY(), radius * 0.26f, fill(0xFFFFFFFF))
    recording.runningSince == null -> {
      val bar = radius * 0.17f
      for (side in listOf(-1, 1)) {
        val x = frame.centerX() + side * radius * 0.2f
        pill(RectF(x - bar / 2, frame.centerY() - radius * 0.3f, x + bar / 2, frame.centerY() + radius * 0.3f), fill(0xFFFFFFFF))
      }
    }
    else -> for ((step, tall) in listOf(0.26f, 0.56f, 0.38f, 0.66f, 0.3f).withIndex()) {
      val x = frame.centerX() + (step - 2) * radius * 0.2f
      val bar = radius * 0.1f
      pill(RectF(x - bar / 2, frame.centerY() - radius * tall / 2, x + bar / 2, frame.centerY() + radius * tall / 2), fill(0xFFFFFFFF))
    }
  }
}
