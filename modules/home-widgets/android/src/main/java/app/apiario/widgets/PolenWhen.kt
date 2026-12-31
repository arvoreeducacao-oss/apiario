package app.apiario.widgets

import java.util.Calendar
import java.util.Locale

internal class PolenWhen(at: Long, now: Long = System.currentTimeMillis()) {
  private enum class Day { TODAY, YESTERDAY, BEFORE }

  private val moment = calendar(at)
  private val hour = moment.get(Calendar.HOUR_OF_DAY)
  private val single = hour < 2
  private val clock = "%d:%02d".format(Locale.ROOT, hour, moment.get(Calendar.MINUTE))
  private val date = "%02d/%02d".format(Locale.ROOT, moment.get(Calendar.DAY_OF_MONTH), moment.get(Calendar.MONTH) + 1)
  private val day = when {
    sameDay(moment, calendar(now)) -> Day.TODAY
    sameDay(moment, calendar(now).apply { add(Calendar.DAY_OF_YEAR, -1) }) -> Day.YESTERDAY
    else -> Day.BEFORE
  }

  val from = when (day) {
    Day.TODAY -> "${if (single) "da" else "das"} $clock"
    Day.YESTERDAY -> "de ontem, $clock"
    Day.BEFORE -> "de $date"
  }

  val since = when (day) {
    Day.TODAY -> "desde ${if (single) "a" else "as"} $clock"
    Day.YESTERDAY -> "desde ontem, $clock"
    Day.BEFORE -> "desde $date"
  }

  val stopped = when (day) {
    Day.TODAY -> "Parou ${if (single) "à" else "às"} $clock"
    Day.YESTERDAY -> "Parou ontem, ${if (single) "à" else "às"} $clock"
    Day.BEFORE -> "Parou em $date"
  }
}

private fun calendar(at: Long) = Calendar.getInstance().apply { timeInMillis = at }

private fun sameDay(one: Calendar, other: Calendar) =
  one.get(Calendar.YEAR) == other.get(Calendar.YEAR) && one.get(Calendar.DAY_OF_YEAR) == other.get(Calendar.DAY_OF_YEAR)
