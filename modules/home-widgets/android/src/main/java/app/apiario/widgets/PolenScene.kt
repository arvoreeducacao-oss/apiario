package app.apiario.widgets

import android.app.PendingIntent
import android.content.Context
import android.graphics.RectF
import android.util.SizeF

internal const val POLEN_DOOR = "tool/polen"
private const val ASK_DOOR = "ask/type"
private const val CHANGE_DOOR = "widgets/change"
private const val NAME = "Pólen"
private const val FRESH_MS = 45 * 60_000L

internal fun polenScene(context: Context, size: SizeF, look: Look, reading: PolenReading, id: Int?): Scene {
  val night = polenScene(PolenSheet(context, size, PolenInk.NIGHT), look, reading, id)
  return polenScene(PolenSheet(context, size, PolenInk.DAY), look, reading, id).also {
    it.night = Night(night, R.drawable.widget_polen_themed)
  }
}

private fun polenScene(sheet: PolenSheet, look: Look, reading: PolenReading, id: Int?): Scene =
  sheet.run {
    when (reading) {
      PolenReading.Closed -> warning(
        Warning("Entre no Pólen para ver o seu widget", "Entrar", "Entre no Pólen", "Entrar", POLEN_DOOR),
      )
      is PolenReading.Cards -> {
        val card = if (look.widget == null) reading.cards.lastOrNull() else reading.cards.find { it.id == look.widget }
        when {
          card != null -> shown(card, reading.online)
          !reading.everRead -> skeleton(look.title ?: NAME)
          !reading.online -> warning(
            Warning("Sem conexão com o Pólen", "Tentar de novo", "Sem conexão", "Tentar", POLEN_DOOR) { PolenProvider.turn(it) },
          )
          look.widget == null -> warning(
            Warning("Peça um widget ao Pólen", "Pedir", "Peça um widget ao Pólen", "Pedir", ASK_DOOR),
          )
          reading.hasMet(look.widget) -> warning(
            Warning(
              "Este widget foi excluído",
              "Escolher outro",
              "Este widget foi excluído",
              "Trocar",
              if (id == null) CHANGE_DOOR else "configure/$id",
            ),
          )
          else -> skeleton(look.title ?: NAME)
        }
      }
    }
  }

private class Warning(
  val text: String,
  val button: String,
  val shortText: String,
  val shortButton: String,
  val door: String,
  val act: ((Context) -> PendingIntent)? = null,
)

private fun PolenSheet.shown(card: PolenCard, online: Boolean): Scene {
  if (card.stopped) {
    val since = card.seen?.let { PolenWhen(it) }
    val stopped = Warning(
      "O widget parou de atualizar",
      "Consertar com o Pólen",
      since?.stopped ?: "Parou de atualizar",
      "Consertar",
      ASK_DOOR,
    )
    return warning(stopped, card.title, since?.since)
  }
  val view = card.view ?: return skeleton(card.title)
  val old = System.currentTimeMillis() - view.readAt >= FRESH_MS
  val age = if (old || !online) PolenWhen(view.readAt).from else null
  say(view.title, age ?: view.note)
  val from = if (small) head(age ?: view.title, offline = !online) else head(view.title, age ?: view.note, offline = !online)
  pieces(from, view)
  return scene(view.doorFor(this))
}

private fun PolenSheet.warning(warning: Warning, title: String = NAME, note: String? = null): Scene {
  val text = if (small) warning.shortText else warning.text
  val button = if (small) warning.shortButton else warning.button
  val from = head(title, note.takeUnless { small })
  val frame = RectF(left, bottom - BUTTON_TALL, right, bottom)
  val lines = wrap(text, style(Weight.BOLD, if (small) 15f else 16f, ink.text), if (small) 3 else 2)
  val middle = if (small) (from + frame.top) / 2 else frame.top - 14f - lines.height / 2f
  say(title, text)
  place(lines, (middle - lines.height / 2f).coerceAtLeast(from + 2f))
  drawButton(button, frame)
  touch(warning.act?.let { Target(frame, button, it) } ?: Target(frame, button, warning.door))
  return scene(warning.door)
}

private fun PolenSheet.skeleton(title: String): Scene {
  val from = head(title)
  val bone = { x: Float, y: Float, wide: Float, tall: Float ->
    draw { drawRoundRect(RectF(x, y, x + wide, y + tall), 6f, 6f, pen.fill(ink.track)) }
  }
  say("$title, lendo pela primeira vez")
  if (small) {
    bone(left, from + 14f, 72f, 24f)
    bone(left, from + 48f, 104f, 14f)
    bone(left, from + 70f, 80f, 12f)
  } else {
    bone(left, from + 17f, 52f, 22f)
    bone(left + 64f, from + 12f, 140f, 14f)
    bone(left + 64f, from + 32f, 96f, 12f)
    bone(left, from + 62f, 180f, 12f)
    bone(left, from + 84f, 160f, 12f)
  }
  return scene(POLEN_DOOR)
}
