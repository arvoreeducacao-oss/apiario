package app.apiario.widgets

import android.content.Context
import android.graphics.Canvas
import android.graphics.RectF
import android.util.SizeF
import kotlin.math.min

private const val QUESTION = "Pergunte ao Pólen"
private const val DICTATE = "Ditar"

internal fun askScene(context: Context, size: SizeF, look: Look): Scene {
  val pen = Pen(context)
  val backdrop = look.backdrop.drawable(Kind.ASK)
  val all = RectF(0f, 0f, size.width, size.height)
  return when {
    size.width < 130 -> Scene(size, backdrop, QUESTION, "ask/type", listOf(Piece(all) { small(pen, size) }))
    size.height < 120 -> {
      val dictate = dictateFrame(size.width, size.height / 2, size.height, size.width >= 270)
      Scene(
        size = size,
        backdrop = backdrop,
        label = QUESTION,
        asked = "ask/type",
        pieces = listOf(Piece(all) { bar(pen, size, dictate) }),
        targets = listOf(Target(dictate, "$DICTATE uma pergunta para o Pólen", "ask/dictate")),
      )
    }
    else -> {
      val field = RectF(16f, size.height - 72f, size.width - 16f, size.height - 16f)
      val dictate = dictateFrame(size.width - 9f, field.centerY(), field.height() + 2f, size.width >= 270)
      Scene(
        size = size,
        backdrop = backdrop,
        label = QUESTION,
        asked = "ask/type",
        pieces = listOf(Piece(all) { tall(pen, size, field, dictate) }),
        targets = listOf(Target(dictate, "$DICTATE uma pergunta para o Pólen", "ask/dictate")),
      )
    }
  }
}

private fun dictateFrame(right: Float, middle: Float, height: Float, worded: Boolean): RectF {
  val tall = min(height - 14f, 46f)
  val edge = min((height - tall) / 2, 14f)
  val wide = if (worded) tall + 48f else tall
  return RectF(right - edge - wide, middle - tall / 2, right - edge, middle + tall / 2)
}

private fun Canvas.small(pen: Pen, size: SizeF) = pen.run {
  val side = shortest(size)
  val type = type(Weight.SEMIBOLD, 13f * textScale, TEXT)
  val named = size.height >= 84 && fit("Perguntar", type, size.width - 16f, 9f)
  val middle = size.height / 2
  picture(Tool.POLEN.logo, size.width / 2, if (named) middle - 12f else middle, side * if (named) 0.44f else 0.56f)
  if (named) write("Perguntar", type, size.width / 2, middle + side * 0.22f + 6f, side = Side.MIDDLE)
}

private fun Canvas.bar(pen: Pen, size: SizeF, dictate: RectF) = pen.run {
  val middle = size.height / 2
  val logoSize = min(size.height * 0.5f, 32f)
  val type = type(Weight.SEMIBOLD, 17f * textScale, TEXT)
  val start = 16f + logoSize + 12f
  val question = pick(listOf(QUESTION, "Perguntar"), type, dictate.left - 10f - start, 13f)
  if (question == null) {
    picture(Tool.POLEN.logo, dictate.left / 2 + 2f, middle, min(size.height * 0.6f, 44f))
  } else {
    picture(Tool.POLEN.logo, 16f + logoSize / 2, middle, logoSize)
    write(question, type, start, middle)
  }
  mic(pen, dictate)
}

private fun Canvas.tall(pen: Pen, size: SizeF, field: RectF, dictate: RectF) = pen.run {
  val stacked = size.width < 270
  val type = type(Weight.EXTRABOLD, (if (stacked) 18f else 22f) * textScale, TEXT)
  val middle = field.top / 2 + 2f
  if (stacked) {
    val logoSize = min(field.top * 0.4f, 44f)
    fit(QUESTION, type, size.width - 40f, 9f)
    val group = logoSize + 10f + type.textSize
    picture(Tool.POLEN.logo, 20f + logoSize / 2, middle - group / 2 + logoSize / 2, logoSize)
    write(QUESTION, type, 20f, middle + group / 2 - type.textSize / 2)
  } else {
    val logoSize = min(field.top * 0.52f, 44f)
    val start = 20f + logoSize + 14f
    picture(Tool.POLEN.logo, 20f + logoSize / 2, middle, logoSize)
    fit(QUESTION, type, size.width - 20f - start, 9f)
    write(QUESTION, type, start, middle)
  }
  pill(field, fill(0x1FFFFFFFL))
  pill(field, stroke(HAIRLINE, 1f))
  val hint = type(Weight.MEDIUM, 15.5f * textScale, TEXT_MUTED)
  val start = field.left + 20f
  pick(listOf("Escreva aqui", "Escreva"), hint, dictate.left - 8f - start, 13f)?.let { write(it, hint, start, field.centerY()) }
  mic(pen, dictate)
}

private fun Canvas.mic(pen: Pen, frame: RectF) = pen.run {
  pill(frame, shade(HONEY_TOP, HONEY_BOTTOM, frame))
  val icon = min(frame.height() * 0.5f, 22f)
  if (frame.width() <= frame.height() + 1f) {
    picture(R.drawable.widget_mic, frame.centerX(), frame.centerY(), icon, INK)
    return@run
  }
  val gap = 5f
  val type = type(Weight.SEMIBOLD, 15f * textScale, INK)
  fit(DICTATE, type, frame.width() - icon - gap - 24f, 10f)
  val left = frame.centerX() - (icon + gap + type.measureText(DICTATE)) / 2
  picture(R.drawable.widget_mic, left + icon / 2, frame.centerY(), icon, INK)
  write(DICTATE, type, left + icon + gap, frame.centerY())
}
