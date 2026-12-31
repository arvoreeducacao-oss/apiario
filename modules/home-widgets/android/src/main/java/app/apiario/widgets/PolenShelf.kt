package app.apiario.widgets

import android.content.Context
import android.content.SharedPreferences
import androidx.core.content.edit
import org.json.JSONArray
import org.json.JSONObject
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL

private const val STORE = "apiario-polen-shelf"
private const val BOXES = "boxes"
private const val SEEN = "seen"
private const val ONLINE = "online"
private const val SAMPLE = "sample"
private const val WAIT_MS = 4000

internal sealed interface PolenReading {
  data object Closed : PolenReading

  class Cards(
    val cards: List<PolenCard>,
    val online: Boolean,
    val everRead: Boolean,
    private val met: Set<String>,
  ) : PolenReading {
    fun hasMet(id: String) = id in met
  }
}

internal object PolenShelf {
  fun sample(context: Context): PolenReading? = store(context).getString(SAMPLE, null)?.let { kept ->
    runCatching {
      val cards = JSONArray(kept).objects().map { PolenCard.of(it) }
      PolenReading.Cards(cards, online = true, everRead = true, met = cards.map { it.id }.toSet())
    }.getOrNull()
  }

  fun show(context: Context, sample: String?): Boolean {
    val stored = store(context)
    if (stored.getString(SAMPLE, null) == sample) return false
    stored.edit(commit = true) { putString(SAMPLE, sample) }
    return true
  }

  @Synchronized
  fun read(context: Context): PolenReading {
    sample(context)?.let { return it }
    val phone = PolenPhone.read(context) ?: return PolenReading.Closed
    val token = phone.token ?: return PolenReading.Closed
    val answer = runCatching { call("${phone.service}/widgets/v1/boxes", "GET", token) }.getOrNull()
    if (answer?.first == HttpURLConnection.HTTP_UNAUTHORIZED) {
      PolenPhone.drop(context, token)
      return kept(context)
    }
    val boxes = answer?.takeIf { it.first == HttpURLConnection.HTTP_OK }?.let { (_, body) ->
      runCatching { JSONObject(body).getJSONArray(BOXES) }.getOrNull()
    }
    store(context).edit(commit = true) {
      boxes?.let { putString(BOXES, it.toString()) }
      putBoolean(ONLINE, boxes != null)
    }
    return kept(context).also { reading ->
      if (boxes != null && reading is PolenReading.Cards) remember(context, reading.cards)
    }
  }

  fun kept(context: Context): PolenReading {
    sample(context)?.let { return it }
    val phone = PolenPhone.read(context)?.takeIf { it.token != null } ?: return PolenReading.Closed
    val stored = store(context)
    val seen = JSONObject(stored.getString(SEEN, null) ?: "{}")
    val boxes = JSONArray(stored.getString(BOXES, null) ?: "[]").objects()
    val cards = boxes.mapNotNull { box ->
      runCatching {
        PolenCard.open(box, phone.agreer, seen.optLong(box.getString("id")).takeIf { it > 0 })
      }.getOrNull()
    }
    return PolenReading.Cards(cards, stored.getBoolean(ONLINE, false), stored.contains(ONLINE), seen.keys().asSequence().toSet())
  }

  fun leave(context: Context) {
    val phone = PolenPhone.read(context)
    PolenPhone.clear(context)
    phone?.token?.let { token -> runCatching { call("${phone.service}/widgets/v1/phone", "DELETE", token) } }
  }

  fun clear(context: Context) = store(context).edit(commit = true) { clear() }

  private fun remember(context: Context, cards: List<PolenCard>) {
    val seen = JSONObject(store(context).getString(SEEN, null) ?: "{}")
    cards.forEach { seen.put(it.id, it.seen ?: 0) }
    store(context).edit(commit = true) { putString(SEEN, seen.toString()) }
  }

  private fun call(address: String, method: String, token: String): Pair<Int, String> {
    val url = URL(address)
    if (url.protocol != "https") throw IOException("The widgets are read only over https")
    val connection = url.openConnection() as HttpURLConnection
    return try {
      connection.requestMethod = method
      connection.connectTimeout = WAIT_MS
      connection.readTimeout = WAIT_MS
      connection.instanceFollowRedirects = false
      connection.setRequestProperty("authorization", "Bearer $token")
      val status = connection.responseCode
      status to if (status == HttpURLConnection.HTTP_OK) connection.inputStream.bufferedReader().use { it.readText() } else ""
    } finally {
      connection.disconnect()
    }
  }

  private fun store(context: Context): SharedPreferences = context.getSharedPreferences(STORE, Context.MODE_PRIVATE)
}
