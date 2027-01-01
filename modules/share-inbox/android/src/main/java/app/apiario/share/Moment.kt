package app.apiario.share

import android.content.Context
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

internal object Moment {
  private const val MINUTE = 60_000L
  private const val HOUR = 60 * MINUTE
  private const val DAY = 24 * HOUR
  private val language: Locale = Locale.forLanguageTag("pt-BR")

  fun text(context: Context, at: Long, now: Long = System.currentTimeMillis()): String {
    val passed = now - at
    val days = Math.round((midnight(now) - midnight(at)).toDouble() / DAY)
    return when {
      passed < MINUTE -> context.getString(R.string.share_now)
      passed < HOUR -> "${passed / MINUTE} min"
      days == 0L || passed < 6 * HOUR -> "${passed / HOUR} h"
      days == 1L -> context.getString(R.string.share_yesterday)
      days < 7 -> format("EEEE", at).substringBefore('-')
      else -> format("d MMM", at).replace(".", "")
    }
  }

  private fun format(pattern: String, at: Long) = SimpleDateFormat(pattern, language).format(Date(at))

  private fun midnight(at: Long): Long = Calendar.getInstance().apply {
    timeInMillis = at
    set(Calendar.HOUR_OF_DAY, 0)
    set(Calendar.MINUTE, 0)
    set(Calendar.SECOND, 0)
    set(Calendar.MILLISECOND, 0)
  }.timeInMillis
}
