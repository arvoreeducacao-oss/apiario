package app.apiario.widgets

import android.content.Context
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RadialGradient
import android.graphics.RectF
import android.graphics.Shader
import android.util.SizeF
import kotlin.math.max

private const val GLOW_SPREAD = 1.34f
private const val NAMED_CELL = 58f
private const val COUNTED_CELL = 38f
private const val SMALLEST_NAME = 8.5f

private data class AppCell(val tool: Tool, val x: Float, val y: Float, val unit: Float, val waiting: Int) {
  val width = CELL_WIDTH * unit
  val height = CELL_HEIGHT * unit

  fun frame(horizontal: Float, vertical: Float = horizontal) =
    RectF(x - width / 2 * horizontal, y - height / 2 * vertical, x + width / 2 * horizontal, y + height / 2 * vertical)
}

internal fun appsScene(context: Context, size: SizeF, look: Look, state: PhoneState): Scene {
  val pen = Pen(context)
  val tools = (look.tools ?: state.home).ifEmpty { Tool.entries.take(1) }
  val inset = if (look.backdrop == Backdrop.NONE) 3f else 10f + shortest(size) * 0.02f
  val comb = arrange(tools.size, size.width - inset * 2, size.height - inset * 2)
  val cells = tools.mapIndexed { index, tool ->
    AppCell(
      tool = tool,
      x = size.width / 2 + comb.centers[index].x,
      y = size.height / 2 + comb.centers[index].y,
      unit = comb.unit,
      waiting = if (look.counts) state.notices.count { it.tool == tool.id } else 0,
    )
  }
  return Scene(
    size = size,
    backdrop = look.backdrop.drawable(Kind.APPS),
    label = "Abrir o Apiário",
    asked = "home",
    pieces = cells.filter { it.waiting > 0 && look.backdrop != Backdrop.NONE }.map { cell -> Piece(cell.frame(GLOW_SPREAD)) { glow(cell) } } +
      cells.map { cell -> Piece(cell.frame(1.02f)) { drawCell(pen, cell, look) } },
    targets = cells.map { cell ->
      val name = cell.tool.label
      Target(
        cell.frame(1f, 0.84f),
        if (cell.waiting > 0) "Abrir $name, ${cell.waiting} esperando você" else "Abrir $name",
        "tool/${cell.tool.id}",
      )
    },
  )
}

private fun Canvas.glow(cell: AppCell) {
  val frame = cell.frame(GLOW_SPREAD)
  val rgb = cell.tool.glow and 0x00FFFFFF
  val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
    shader = RadialGradient(
      cell.x,
      cell.y,
      frame.height() / 2,
      intArrayOf((0xB3000000 or rgb).toInt(), (0x59000000L or rgb).toInt(), rgb.toInt()),
      floatArrayOf(0.5f, 0.78f, 1f),
      Shader.TileMode.CLAMP,
    )
  }
  drawOval(frame, paint)
}

private fun Canvas.drawCell(pen: Pen, cell: AppCell, look: Look) = pen.run {
  val shape = hexagon(cell.x, cell.y, cell.unit)
  val tool = cell.tool
  when (look.cells) {
    CellStyle.COLOR -> drawPath(shape, shade(tool.top, tool.bottom, cell.frame(1f)))
    CellStyle.LIGHT -> drawPath(shape, fill(0xFFFFFFFF))
    CellStyle.GLASS -> drawPath(shape, fill(0x2EFFFFFFL))
  }
  drawPath(shape, stroke(if (look.cells == CellStyle.GLASS) 0x4DFFFFFFL else 0x29FFFFFFL, max(cell.unit, 0.6f)))

  val ink = when (look.cells) {
    CellStyle.COLOR -> tool.ink
    CellStyle.LIGHT -> INK
    CellStyle.GLASS -> TEXT
  }
  val name = type(Weight.SEMIBOLD, 14.5f * cell.unit * textScale, ink)
  val named = look.names && cell.width >= NAMED_CELL && fit(tool.label, name, cell.width * 0.84f, SMALLEST_NAME)
  val logoSize = cell.width * if (named) 0.35f else 0.46f
  val logoY = if (named) cell.y - cell.height * 0.1f else cell.y
  if (look.cells == CellStyle.COLOR) logo(tool, cell.x, logoY, logoSize) else tile(tool, cell.x, logoY, logoSize * 1.05f)
  if (named) write(tool.label, name, cell.x, cell.y + cell.height * 0.21f, side = Side.MIDDLE)
  if (cell.waiting > 0) badge(pen, cell)
}

private fun Canvas.badge(pen: Pen, cell: AppCell) = pen.run {
  if (cell.width < COUNTED_CELL) {
    val radius = cell.width * 0.15f
    val dot = RectF(0f, 0f, radius * 2, radius * 2).apply { offset(cell.x + cell.width * 0.44f - radius * 1.5f, cell.y - cell.height * 0.42f) }
    pill(dot, shade(HONEY_TOP, HONEY_BOTTOM, dot))
    return@run
  }
  val text = if (cell.waiting > 99) "99+" else cell.waiting.toString()
  val height = (cell.width * 0.27f).coerceIn(14f, 28f)
  val type = type(Weight.EXTRABOLD, height * 0.62f, INK)
  val width = max(height, type.measureText(text) + height * 0.6f)
  val centerX = cell.x + cell.width * 0.5f - width / 2
  val centerY = cell.y - cell.height * 0.34f
  val frame = RectF(centerX - width / 2, centerY - height / 2, centerX + width / 2, centerY + height / 2)
  pill(frame, shade(HONEY_TOP, HONEY_BOTTOM, frame))
  write(text, type, centerX, centerY, side = Side.MIDDLE)
}
