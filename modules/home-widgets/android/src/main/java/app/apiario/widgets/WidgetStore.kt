package app.apiario.widgets

import android.content.Context
import android.content.SharedPreferences
import androidx.core.content.edit

private const val STORE = "apiario-widgets"
private const val HOME = "home"
private const val NOTICES_ON = "notices-on"

internal data class Recording(val recordedMs: Long, val runningSince: Long?)

internal data class PhoneState(
  val notices: List<KeptNotice>,
  val home: List<Tool>,
  val noticesOn: Boolean,
  val recording: Recording?,
  private val shelf: Lazy<PolenReading>,
) {
  val polen by shelf
}

internal object WidgetStore {
  @Volatile
  var recording: Recording? = null

  fun state(context: Context): PhoneState {
    val stored = store(context)
    return PhoneState(
      notices = NoticeInbox.read(context),
      home = stored.getString(HOME, null)?.let { Tool.listOf(it.split(",")) } ?: Tool.entries.take(6),
      noticesOn = stored.getBoolean(NOTICES_ON, false),
      recording = recording,
      shelf = lazy { PolenShelf.kept(context) },
    )
  }

  fun saveApp(context: Context, home: List<Tool>, noticesOn: Boolean): Boolean {
    val stored = store(context)
    val ids = home.joinToString(",") { it.id }
    if (stored.getString(HOME, null) == ids && stored.contains(NOTICES_ON) && stored.getBoolean(NOTICES_ON, false) == noticesOn) {
      return false
    }
    stored.edit(commit = true) {
      putString(HOME, ids)
      putBoolean(NOTICES_ON, noticesOn)
    }
    return true
  }

  fun look(context: Context, kind: Kind, id: Int): Look = Look.read(kind, store(context).getString(lookKey(id), null))

  fun saveLook(context: Context, id: Int, look: Look) = store(context).edit(commit = true) { putString(lookKey(id), look.toJson()) }

  fun forgetLooks(context: Context, ids: IntArray) = store(context).edit(commit = true) { ids.forEach { remove(lookKey(it)) } }

  fun moveLooks(context: Context, from: IntArray, to: IntArray) {
    val stored = store(context)
    val looks = from.map { stored.getString(lookKey(it), null) }
    stored.edit(commit = true) {
      from.forEach { remove(lookKey(it)) }
      to.zip(looks).forEach { (id, look) -> look?.let { putString(lookKey(id), it) } }
    }
  }

  private fun lookKey(id: Int) = "look-$id"

  private fun store(context: Context): SharedPreferences = context.getSharedPreferences(STORE, Context.MODE_PRIVATE)
}
