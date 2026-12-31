package app.apiario.widgets

import android.content.Context
import android.graphics.Canvas
import android.graphics.RectF
import android.util.SizeF
import androidx.annotation.DrawableRes
import java.util.Calendar
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min

private const val HEADER = "Precisa de você"
private const val SIDE = 16f
private const val HEAD = 44f
private const val ROW = 50f
private const val LINE = 18f

internal fun noticesScene(context: Context, size: SizeF, look: Look, state: PhoneState): Scene {
  val pen = Pen(context)
  val backdrop = look.backdrop.drawable(Kind.NOTICES)
  val shown = look.tools?.map { it.id }?.toSet()
  val notices = state.notices.filter { shown == null || it.tool in shown }
  val all = RectF(0f, 0f, size.width, size.height)
  if (notices.isEmpty()) {
    val text = if (state.noticesOn) "Nada esperando você" else "Ligue os avisos no Apiário"
    val icon = if (state.noticesOn) R.drawable.widget_check else R.drawable.widget_bell
    return Scene(size, backdrop, text, if (state.noticesOn) "home" else "notices/on", listOf(Piece(all) { quiet(pen, size, text, icon) }))
  }
  val least = ROW * max(pen.textScale, 1f)
  val headed = size.width >= 150 && size.height >= least * 2 + HEAD
  val top = if (headed) HEAD else 6f
  val space = size.height - top - 6f
  val rows = floor(space / least).toInt().coerceIn(1, notices.size)
  val roomy = space / rows >= least + LINE
  val rowHeight = min(space / rows, least + if (roomy) LINE + 6f else 8f)
  val start = if (headed) top else (size.height - rows * rowHeight) / 2
  val frames = notices.take(rows).mapIndexed { index, notice ->
    notice to RectF(0f, start + index * rowHeight, size.width, start + (index + 1) * rowHeight)
  }
  return Scene(
    size = size,
    backdrop = backdrop,
    label = "$HEADER: ${notices.size}",
    asked = "home",
    pieces = listOf(
      Piece(all) {
        if (headed) heading(pen, size, notices.size - rows)
        frames.forEachIndexed { index, (notice, frame) -> row(pen, notice, frame, divided = index > 0, roomy = roomy) }
      },
    ),
    targets = frames.map { (notice, frame) ->
      Target(
        RectF(frame).apply { inset(6f, 1f) },
        "Abrir ${Tool.of(notice.tool)?.label.orEmpty()}: ${notice.title}, ${moment(notice.at)}",
        "notice/${notice.id}",
      )
    },
  )
}

private fun Canvas.quiet(pen: Pen, size: SizeF, text: String, @DrawableRes icon: Int) = pen.run {
  val type = type(Weight.SEMIBOLD, 16f * textScale, TEXT)
  val markSize = min(shortest(size) * 0.42f, 56f)
  val stacked = size.height >= 110
  val room = if (stacked) size.width - SIDE * 2 else size.width - SIDE * 2 - markSize - 12f
  val named = fit(text, type, room, 10.5f)
  val markX = if (stacked || !named) size.width / 2 else SIDE + markSize / 2
  val markY = if (stacked && named) size.height / 2 - 16f else size.height / 2
  val frame = RectF(markX - markSize / 2, markY - markSize / 2, markX + markSize / 2, markY + markSize / 2)
  drawPath(hexagon(markX, markY, markSize / CELL_HEIGHT), shade(HONEY_TOP, HONEY_BOTTOM, frame))
  picture(icon, markX, markY, markSize * 0.46f, INK)
  if (named && stacked) write(text, type, size.width / 2, markY + markSize / 2 + 22f, side = Side.MIDDLE)
  if (named && !stacked) write(text, type, markX + markSize / 2 + 12f, markY)
}

private fun Canvas.heading(pen: Pen, size: SizeF, hidden: Int) = pen.run {
  val middle = 26f
  val counted = hidden > 0 && size.width >= 230
  val type = type(Weight.EXTRABOLD, 16f * textScale, TEXT)
  fit(HEADER, type, size.width - SIDE * 2 - if (counted) 60f else 0f, 11f)
  write(HEADER, type, SIDE, middle)
  if (counted) write("mais $hidden", type(Weight.SEMIBOLD, 13f * textScale, TEXT_MUTED), size.width - SIDE, middle, side = Side.END)
}

private fun Canvas.row(pen: Pen, notice: KeptNotice, frame: RectF, divided: Boolean, roomy: Boolean) = pen.run {
  val tool = Tool.of(notice.tool) ?: return@run
  val middle = frame.centerY()
  if (divided) drawRect(RectF(SIDE, frame.top - 0.5f, frame.right - SIDE, frame.top + 0.5f), fill(HAIRLINE))
  if (frame.width() < 130) {
    tile(tool, frame.centerX(), middle, 34f)
    return@run
  }
  tile(tool, SIDE + 17f, middle, 34f)
  val start = SIDE + 34f + 12f
  val buttoned = frame.width() >= 250f
  val button = RectF(frame.right - SIDE - 56f, middle - 17f, frame.right - SIDE, middle + 17f)
  val room = (if (buttoned) button.left - 10f else frame.right - SIDE) - start
  val lift = (if (roomy) 18.5f else 9.5f) * textScale
  write(notice.title, type(Weight.SEMIBOLD, 15f * textScale, TEXT), start, middle - lift, room)
  if (roomy) write(notice.body, type(Weight.MEDIUM, 13.5f * textScale, 0xE0FFF9F4), start, middle + 0.5f * textScale, room)
  write(
    "${tool.label}, ${moment(notice.at)}",
    type(Weight.MEDIUM, 12.5f * textScale, TEXT_MUTED),
    start,
    middle + (if (roomy) 19f else 10f) * textScale,
    room,
  )
  if (buttoned) {
    pill(button, fill(0xFFFFFFFF))
    write("Ver", type(Weight.SEMIBOLD, 14.5f, INK), button.centerX(), middle, side = Side.MIDDLE)
  }
}

private fun moment(at: Long): String {
  val then = Calendar.getInstance().apply { timeInMillis = at }
  val today = Calendar.getInstance().apply {
    set(Calendar.HOUR_OF_DAY, 0)
    set(Calendar.MINUTE, 0)
    set(Calendar.SECOND, 0)
    set(Calendar.MILLISECOND, 0)
  }
  val yesterday = (today.clone() as Calendar).apply { add(Calendar.DAY_OF_YEAR, -1) }
  return when {
    then >= today -> "%d:%02d".format(then[Calendar.HOUR_OF_DAY], then[Calendar.MINUTE])
    then >= yesterday -> "ontem"
    else -> "%02d/%02d".format(then[Calendar.DAY_OF_MONTH], then[Calendar.MONTH] + 1)
  }
}
