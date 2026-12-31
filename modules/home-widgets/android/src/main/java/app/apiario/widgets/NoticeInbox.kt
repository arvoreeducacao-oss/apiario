package app.apiario.widgets

import android.content.Context
import android.content.SharedPreferences
import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject

private const val STORE = "apiario-notices"
private const val LIST = "list"
private const val MAX_NOTICES = 50
private const val MAX_AGE_MS = 3 * 24 * 60 * 60 * 1000L

data class KeptNotice(
  val id: String,
  val tool: String,
  val title: String,
  val body: String,
  val url: String,
  val at: Long,
) {
  fun toMap(): Map<String, Any> =
    mapOf("id" to id, "tool" to tool, "title" to title, "body" to body, "url" to url, "at" to at.toDouble())

  fun toJson() = JSONObject(mapOf("id" to id, "tool" to tool, "title" to title, "body" to body, "url" to url, "at" to at))

  companion object {
    fun fromJson(json: JSONObject) =
      KeptNotice(
        id = json.getString("id"),
        tool = json.getString("tool"),
        title = json.getString("title"),
        body = json.getString("body"),
        url = json.getString("url"),
        at = json.getLong("at"),
      )
  }
}

object NoticeInbox {
  @Synchronized
  fun read(context: Context, now: Long = System.currentTimeMillis()): List<KeptNotice> {
    val list = try {
      JSONArray(store(context).getString(LIST, null) ?: return emptyList())
    } catch (_: JSONException) {
      return emptyList()
    }
    return (0 until list.length())
      .mapNotNull { index ->
        try {
          KeptNotice.fromJson(list.getJSONObject(index))
        } catch (_: JSONException) {
          null
        }
      }
      .filter { now - it.at < MAX_AGE_MS }
      .sortedByDescending { it.at }
  }

  @Synchronized
  fun keep(context: Context, notice: KeptNotice) {
    val others = read(context).filter { it.id != notice.id }
    write(context, (listOf(notice) + others).take(MAX_NOTICES))
  }

  @Synchronized
  fun remove(context: Context, ids: Collection<String>): Boolean {
    val current = read(context)
    val next = current.filter { it.id !in ids }
    if (next.size == current.size) {
      return false
    }
    write(context, next)
    return true
  }

  fun forget(context: Context, id: String) {
    if (remove(context, listOf(id))) Widgets.refresh(context, listOf(Kind.APPS, Kind.NOTICES))
  }

  private fun write(context: Context, notices: List<KeptNotice>) {
    val list = JSONArray(notices.map { it.toJson() })
    store(context).edit().putString(LIST, list.toString()).commit()
  }

  private fun store(context: Context): SharedPreferences =
    context.getSharedPreferences(STORE, Context.MODE_PRIVATE)
}
