package app.apiario.share

import android.content.Context
import android.content.SharedPreferences
import androidx.core.content.edit
import org.json.JSONArray
import org.json.JSONObject
import java.text.Normalizer

internal data class Talk(
  val tool: String,
  val id: String,
  val title: String,
  val note: String? = null,
  val at: Long? = null,
  val state: State? = null,
) {
  enum class State(val id: String) {
    WORKS("works"),
    WAITS("waits");

    companion object {
      fun of(id: Any?): State? = entries.find { it.id == id }
    }
  }

  val key: String get() = "$tool:$id"

  fun toJson(): JSONObject = JSONObject()
    .put("id", id)
    .put("title", title)
    .putOpt("note", note)
    .putOpt("at", at)
    .putOpt("state", state?.id)

  companion object {
    fun of(tool: String, kept: JSONObject) = Talk(
      tool,
      kept.getString("id"),
      kept.getString("title"),
      kept.optString("note").ifEmpty { null },
      kept.optLong("at").takeIf { it > 0 },
      State.of(kept.optString("state")),
    )

    fun of(tool: String, told: Map<String, Any?>): Talk? {
      val id = told["id"] as? String ?: return null
      val title = told["title"] as? String ?: return null
      return Talk(tool, id, title, told["note"] as? String, (told["at"] as? Number)?.toLong(), State.of(told["state"]))
    }
  }
}

internal object Talks {
  private const val TOLD = "told-"
  private const val PICKED = "picked"
  private const val STATE_LIFE_MS = 5 * 60 * 1000L
  private const val LIFE_MS = 30 * 24 * 60 * 60 * 1000L

  private fun store(context: Context): SharedPreferences = context.getSharedPreferences("share-talks", Context.MODE_PRIVATE)

  fun keep(context: Context, tool: String, talks: List<Talk>) {
    store(context).edit {
      if (talks.isEmpty()) {
        remove(TOLD + tool)
      } else {
        val listed = JSONArray(talks.map { it.toJson() })
        putString(TOLD + tool, JSONObject().put("at", System.currentTimeMillis()).put("talks", listed).toString())
      }
    }
  }

  fun of(context: Context, tool: String): List<Talk> {
    val told = store(context).getString(TOLD + tool, null) ?: return emptyList()
    return runCatching {
      val kept = JSONObject(told)
      val age = System.currentTimeMillis() - kept.getLong("at")
      val talks = kept.getJSONArray("talks")
      if (age > LIFE_MS) return emptyList()
      List(talks.length()) { Talk.of(tool, talks.getJSONObject(it)) }.map { if (age < STATE_LIFE_MS) it else it.copy(state = null) }
    }.getOrDefault(emptyList())
  }

  fun picked(context: Context): Map<String, Long> {
    val kept = store(context).getString(PICKED, null) ?: return emptyMap()
    return runCatching { JSONObject(kept).let { all -> all.keys().asSequence().associateWith(all::getLong) } }.getOrDefault(emptyMap())
  }

  fun pick(context: Context, talk: Talk) {
    val now = System.currentTimeMillis()
    val recent = picked(context).filterValues { now - it < LIFE_MS } + (talk.key to now)
    store(context).edit { putString(PICKED, JSONObject(recent).toString()) }
  }

  fun clear(context: Context) = store(context).edit { clear() }
}

internal class TalkShelf(talks: List<Talk>, picked: Map<String, Long>) {
  private val talks = talks.sortedByDescending { maxOf(it.at ?: 0, picked[it.key] ?: 0) }

  fun recent(): List<Talk> {
    val seen = mutableMapOf<String, Int>()
    return talks.filter { talk ->
      val place = (seen[talk.tool] ?: 0) + 1
      seen[talk.tool] = place
      place <= MOST_OF_EACH
    }
  }

  fun found(asked: String): List<Talk> {
    val words = words(asked)
    if (words.isEmpty()) return recent()
    return talks.filter { talk ->
      val said = plain(listOfNotNull(talk.title, talk.note, Destination.of(talk.tool)?.label).joinToString(" "))
      words.all { it in said }
    }
  }

  companion object {
    private const val MOST_OF_EACH = 8
    private val MARKS = Regex("\\p{Mn}+")

    fun words(asked: String): List<String> = plain(asked).split(' ').filter { it.isNotEmpty() }

    fun plain(text: String): String = text.map { plain(it) }.joinToString("")

    private fun plain(letter: Char): Char =
      (Normalizer.normalize(letter.toString(), Normalizer.Form.NFD).replace(MARKS, "").firstOrNull() ?: letter).lowercaseChar()
  }
}
