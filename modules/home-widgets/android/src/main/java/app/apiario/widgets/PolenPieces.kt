package app.apiario.widgets

import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.text.TextPaint
import kotlin.math.ceil
import kotlin.math.max
import kotlin.math.roundToInt

private const val ROW = 23f
private const val TALL_ROW = 54f
private const val LOOSE = 1.35f
private const val LEAD_SPAN = 56f
private const val COLUMN = 48f
private const val TALLEST_COLUMN = 120f
private const val SPLIT_BAR = 14f
private const val SPLIT_KEY = SPLIT_BAR + 6f
private const val SPLIT_ROW = 32f

internal fun PolenSheet.pieces(from: Float, view: PolenView) = fill(from) { face ->
  val pieces = view.face(face)
  pieces.mapIndexed { index, piece -> block(piece, pieces.getOrNull(index - 1), pieces.getOrNull(index + 1)) }
}

private fun PolenSheet.block(piece: PolenPiece, before: PolenPiece?, after: PolenPiece?): Block = when (piece) {
  is PolenPiece.Words -> words(piece, gap = if (before is PolenPiece.Ring) 10f else 4f)
  is PolenPiece.Number -> number(piece, sinks = after is PolenPiece.Progress)
  is PolenPiece.Progress -> progress(piece)
  is PolenPiece.Ring -> if (small) ringSmall(piece) else ring(piece)
  is PolenPiece.Split -> split(piece, sinks = after == null && face != PolenSize.LARGE)
  is PolenPiece.Bars -> bars(piece)
  is PolenPiece.Next -> if (small) nextSmall(piece) else next(piece)
  is PolenPiece.Rows -> rows(piece, gap = if (before == null || before is PolenPiece.Next) 6f else 0f)
  is PolenPiece.Go -> Block(gap = 8f, least = BUTTON_TALL, sinks = true) { top, tall ->
    go(piece.button, RectF(left, top, right, top + tall))
  }
}

private fun PolenSheet.words(words: PolenPiece.Words, gap: Float): Block {
  val type = when (words.tone) {
    PolenTone.STRONG -> style(Weight.BOLD, 15f, ink.text)
    PolenTone.PLAIN -> style(Weight.REGULAR, 14f, ink.text)
    PolenTone.MUTED -> style(Weight.REGULAR, 14f, ink.muted)
  }
  val text = wrap(words.text, type, if (small) 2 else 1)
  return Block(gap = gap, least = text.height.toFloat()) { top, _ ->
    say(words.text)
    place(text, top)
  }
}

private fun PolenSheet.big(text: String): TextPaint =
  style(Weight.EXTRABOLD, 32f, ink.text, digits = true).apply {
    letterSpacing = -0.02f
    pen.squeeze(text, this, span, 0.6f)
  }

private fun PolenSheet.number(number: PolenPiece.Number, sinks: Boolean): Block {
  val value = big(number.value)
  val label = style(Weight.REGULAR, 14f, ink.muted)
  val valueTall = value.tall()
  val labelTall = if (number.label == null) 0f else label.tall() + 4f
  return Block(gap = if (sinks) 0f else 6f, least = valueTall + labelTall, sinks = sinks) { top, _ ->
    say(number.value, number.label)
    draw {
      pen.run {
        write(number.value, value, left, top + valueTall / 2, span)
        number.label?.let { write(it, label, left, top + valueTall + 4f + label.tall() / 2, span) }
      }
    }
  }
}

private fun PolenSheet.progress(progress: PolenPiece.Progress) =
  Block(gap = 12f, least = 8f) { top, tall ->
    say("${(progress.share * 100).roundToInt()}%")
    draw {
      val whole = RectF(left, top, right, top + tall)
      pen.run {
        pill(whole, fill(ink.track))
        if (progress.share > 0) {
          pill(RectF(left, top, left + max(span * progress.share, tall), top + tall), fill(ink.mark))
        }
      }
    }
  }

private fun PolenSheet.dial(ring: PolenPiece.Ring, x: Float, y: Float, wide: Float) {
  val center = style(Weight.EXTRABOLD, wide * 0.28f / pen.textScale, ink.text, digits = true).apply { letterSpacing = -0.02f }
  pen.squeeze(ring.center, center, wide * 0.68f, 0.4f)
  draw {
    val thick = wide * 0.12f
    val round = RectF(x + thick / 2, y + thick / 2, x + wide - thick / 2, y + wide - thick / 2)
    pen.run {
      drawArc(round, 0f, 360f, false, stroke(ink.track, thick))
      if (ring.share > 0) {
        drawArc(round, -90f, 360f * ring.share, false, stroke(ink.mark, thick).apply { strokeCap = Paint.Cap.ROUND })
      }
      write(ring.center, center, x + wide / 2, y + wide / 2, wide, Side.MIDDLE)
    }
  }
}

private fun PolenSheet.ring(ring: PolenPiece.Ring): Block {
  val least = if (face == PolenSize.LARGE) 112f else 96f
  return Block(gap = 8f, least = least, stretch = { room -> room.coerceIn(0f, max(0f, span * 0.45f - least)) }) { top, wide ->
    say(ring.center, ring.label)
    dial(ring, left, top, wide)
    ring.label?.let {
      val start = left + wide + 16f
      val label = wrap(it, style(Weight.BOLD, 16f, ink.text), 3, right - start)
      place(label, top + (wide - label.height) / 2, start)
    }
  }
}

private fun PolenSheet.ringSmall(ring: PolenPiece.Ring): Block {
  val label = style(Weight.REGULAR, 14f, ink.muted)
  val foot = if (ring.label == null) 0f else label.tall() + 4f
  val least = if (ring.label == null) 96f else 72f
  return Block(gap = 8f, least = least + foot, stretch = { room -> room.coerceIn(0f, max(0f, span - least)) }) { top, tall ->
    say(ring.center, ring.label)
    val wide = tall - foot
    dial(ring, left, top, wide)
    ring.label?.let { draw { pen.run { write(it, label, left, top + wide + 4f + label.tall() / 2, span) } } }
  }
}

private fun PolenSheet.split(split: PolenPiece.Split, sinks: Boolean): Block {
  val large = face == PolenSize.LARGE
  val across = if (face == PolenSize.MEDIUM) 2 else 1
  val name = style(Weight.REGULAR, if (large) 15f else 13f, ink.text)
  val value = style(Weight.BOLD, if (large) 15f else 13f, ink.text, digits = true)
  val closest = max(if (large) SPLIT_ROW else if (small) 20f else 22f, name.tall())
  val lines = ceil(split.slices.size / across.toFloat()).coerceAtLeast(1f)
  val wide = (span - 16f * (across - 1)) / across
  return Block(
    gap = if (large) 10f else 8f,
    least = SPLIT_KEY + closest * lines,
    sinks = sinks,
    stretch = { room -> room.coerceIn(0f, max(0f, SPLIT_ROW - closest) * lines) },
  ) { top, tall ->
    val step = (tall - SPLIT_KEY) / lines
    say(split.slices.joinToString(", ") { "${it.label}: ${it.value}" })
    draw { splitBar(this@split, split.slices, top) }
    split.slices.forEachIndexed { index, slice ->
      val start = left + (index % across) * (wide + 16f)
      val middle = top + SPLIT_KEY + step * (index / across) + step / 2
      val valueWide = value.measureText(slice.value)
      draw {
        pen.run {
          drawRoundRect(RectF(start, middle - 4f, start + 8f, middle + 4f), 3f, 3f, fill(ink.slice(index)))
          write(slice.label, name, start + 14f, middle, wide - 14f - valueWide - 8f)
          write(slice.value, value, start + wide, middle, side = Side.END)
        }
      }
    }
  }
}

private fun Canvas.splitBar(sheet: PolenSheet, slices: List<PolenSlice>, top: Float) = sheet.run {
  val between = 2f
  val room = span - between * (slices.size - 1)
  save()
  clipPath(Path().apply { addRoundRect(RectF(left, top, right, top + SPLIT_BAR), 5f, 5f, Path.Direction.CW) })
  var start = left
  slices.forEachIndexed { index, slice ->
    val end = if (index == slices.lastIndex) right else start + max(4f, room * slice.share)
    drawRect(start, top, end, top + SPLIT_BAR, pen.fill(ink.slice(index)))
    start = end + between
  }
  restore()
}

private fun PolenSheet.bars(piece: PolenPiece.Bars): Block {
  val label = style(Weight.REGULAR, 12f, ink.muted)
  val labelTall = label.tall()
  val gap = 6f
  val wide = (span - gap * (piece.bars.size - 1)) / piece.bars.size.coerceAtLeast(1)
  return Block(
    gap = 12f,
    least = COLUMN + 4f + labelTall,
    sinks = true,
    stretch = { room -> room.coerceIn(0f, TALLEST_COLUMN - COLUMN) },
  ) { top, tall ->
    val tallest = tall - 4f - labelTall
    say(piece.bars.joinToString(", ") { "${it.label}: ${it.value}" })
    draw {
      piece.bars.forEachIndexed { index, bar ->
        val start = left + index * (wide + gap)
        val floor = top + tallest
        pen.run {
          save()
          clipRect(start, top, start + wide, floor)
          val column = RectF(start, floor - tallest * bar.share.coerceAtLeast(0.06f), start + wide, floor + 4f)
          drawRoundRect(column, 4f, 4f, fill(if (bar.marked) ink.mark else ink.track))
          restore()
          val type = TextPaint(label)
          squeeze(bar.label, type, wide, 0.7f)
          write(bar.label, type, start + wide / 2, floor + 4f + labelTall / 2, wide, Side.MIDDLE)
        }
      }
    }
  }
}

private fun PolenSheet.nextSmall(next: PolenPiece.Next): Block {
  val lead = next.lead?.let { big(it) }
  val leadTall = lead?.let { it.tall() + 4f } ?: 0f
  val title = wrap(
    next.title,
    if (lead == null) style(Weight.BOLD, 16f, ink.text) else style(Weight.SEMIBOLD, 14f, ink.text),
    if (lead == null) 2 else 1,
  )
  val detail = next.detail?.takeIf { next.button == null }
  val detailed = style(Weight.REGULAR, 13f, ink.muted)
  val foot = if (next.button == null) 0f else BUTTON_TALL + 6f
  return Block(
    gap = 8f,
    least = leadTall + title.height + (if (detail == null) 0f else detailed.tall()) + foot,
    stretch = { room -> if (next.button == null) 0f else room },
  ) { top, tall ->
    say(next.lead, next.title, next.detail)
    place(title, top + leadTall)
    draw {
      pen.run {
        if (next.lead != null && lead != null) write(next.lead, lead, left, top + (leadTall - 4f) / 2, span)
        detail?.let { write(it, detailed, left, top + leadTall + title.height + detailed.tall() / 2, span) }
      }
    }
    next.button?.let { go(it, RectF(left, top + tall - BUTTON_TALL, right, top + tall)) }
  }
}

private fun PolenSheet.next(next: PolenPiece.Next): Block {
  val lead = style(Weight.BOLD, 20f, ink.text, digits = true)
  val title = style(Weight.BOLD, 15f, ink.text)
  val detail = style(Weight.REGULAR, 13f, ink.muted)
  val texts = title.tall() + if (next.detail == null) 0f else detail.tall()
  return Block(gap = 6f, least = max(BUTTON_TALL, texts)) { top, tall ->
    say(next.lead, next.title, next.detail)
    val middle = top + tall / 2
    val start = left + if (next.lead == null) 0f else max(LEAD_SPAN, lead.measureText(next.lead)) + 12f
    val buttonWide = next.button?.let { style(Weight.BOLD, 14f, ink.buttonText).measureText(it.label) + 32f } ?: 0f
    val end = right - if (next.button == null) 0f else buttonWide + 12f
    draw {
      pen.run {
        next.lead?.let { write(it, lead, left, middle) }
        write(next.title, title, start, middle - texts / 2 + title.tall() / 2, end - start)
        next.detail?.let { write(it, detail, start, middle + texts / 2 - detail.tall() / 2, end - start) }
      }
    }
    next.button?.let { go(it, RectF(right - buttonWide, middle - BUTTON_TALL / 2, right, middle + BUTTON_TALL / 2)) }
  }
}

private fun PolenSheet.rows(piece: PolenPiece.Rows, gap: Float): Block {
  val tall = piece.rows.any { it.detail != null }
  val closest = (if (tall) TALL_ROW else ROW) * pen.textScale.coerceAtLeast(1f)
  val fitting = { room: Float -> (room / closest).toInt().coerceIn(0, piece.rows.size) }
  val spread = { room: Float -> room.coerceIn(0f, fitting(room) * closest * LOOSE) }
  return Block(gap = gap, least = 0f, stretch = spread) { top, height ->
    val shown = piece.rows.take(fitting(height))
    val step = height / shown.size.coerceAtLeast(1)
    shown.forEachIndexed { index, item ->
      say(listOfNotNull(item.lead, item.title, item.detail).joinToString(" "))
      val frame = RectF(left, top + index * step, right, top + (index + 1) * step)
      drawRow(item, frame, tall, divided = tall && index > 0)
      val door = doorOf(item.link)
      if (tall && !small && door != null) touch(Target(frame, item.title, door))
    }
  }
}

private fun PolenSheet.drawRow(row: PolenRow, frame: RectF, tall: Boolean, divided: Boolean) {
  val lead = style(Weight.REGULAR, 14f, ink.muted, digits = true)
  val title = if (tall) style(Weight.SEMIBOLD, 15f, ink.text) else style(Weight.REGULAR, 14f, ink.text)
  val detail = style(Weight.REGULAR, 13f, ink.muted)
  val texts = title.tall() + if (row.detail == null) 0f else detail.tall()
  val start = left + if (row.lead == null) 0f else max(LEAD_SPAN, lead.measureText(row.lead)) + 12f
  draw {
    pen.run {
      if (divided) drawRect(left, frame.top, right, frame.top + 1f, fill(ink.line))
      row.lead?.let { write(it, lead, left, frame.centerY()) }
      write(row.title, title, start, frame.centerY() - texts / 2 + title.tall() / 2, right - start)
      row.detail?.let { write(it, detail, start, frame.centerY() + texts / 2 - detail.tall() / 2, right - start) }
    }
  }
}

private fun PolenSheet.go(button: PolenButton, frame: RectF) {
  drawButton(button.label, frame)
  doorOf(button.link)?.let { touch(Target(frame, button.label, it)) }
}

internal fun doorOf(link: String?): String? =
  link?.takeIf { it.startsWith("https://") }?.let { "page/${SealedBox.encode(it.toByteArray())}" }

internal fun PolenView.doorFor(sheet: PolenSheet): String {
  val pieces = face(sheet.face)
  val buttons = pieces.mapNotNull {
    when (it) {
      is PolenPiece.Next -> it.button?.link
      is PolenPiece.Go -> it.button.link
      else -> null
    }
  }
  val rows = pieces.filterIsInstance<PolenPiece.Rows>().flatMap { it.rows }.map { it.link }
  val wanted = (if (sheet.small) buttons else emptyList()) + link + rows
  return wanted.firstNotNullOfOrNull(::doorOf) ?: POLEN_DOOR
}
