package app.apiario.replies.calls

import app.apiario.replies.BuildConfig
import app.apiario.replies.HiveHttp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext
import org.json.JSONException
import org.json.JSONObject
import java.io.IOException

private const val SERVICE = "${BuildConfig.NOTICES}/calls/v1"
private const val TRIES = 3
private const val AGAIN_AFTER_MS = 700L

internal class SeenRing(
  val id: String,
  val title: String,
  val subtitle: String,
  val url: String,
  val over: String?,
)

internal sealed interface Look {
  class Ring(val ring: SeenRing) : Look

  data object Over : Look

  data object Unreachable : Look
}

internal sealed interface Answer {
  class Line(val line: JSONObject) : Answer

  data object Taken : Answer

  data object Unreachable : Answer
}

internal object RingRoad {
  suspend fun look(ticket: String): Look {
    val (status, ring) = send("ring", "GET", ticket) ?: return Look.Unreachable
    return when (status) {
      200 -> seen(ring)?.let(Look::Ring) ?: Look.Unreachable
      401, 404 -> Look.Over
      else -> Look.Unreachable
    }
  }

  suspend fun answer(ticket: String): Answer {
    repeat(TRIES) { attempt ->
      if (attempt > 0) delay(AGAIN_AFTER_MS)
      val (status, told) = send("answer", "POST", ticket) ?: return@repeat
      if (status == 409 || status == 401) return Answer.Taken
      val line = told.optJSONObject("line")
      if (status == 200 && line != null) return Answer.Line(line)
    }
    return Answer.Unreachable
  }

  private fun seen(ring: JSONObject): SeenRing? =
    try {
      SeenRing(
        id = ring.getString("id"),
        title = ring.getString("title"),
        subtitle = ring.optString("subtitle"),
        url = ring.getString("url"),
        over = if (ring.isNull("over")) null else ring.getString("over"),
      )
    } catch (_: JSONException) {
      null
    }

  private suspend fun send(path: String, method: String, ticket: String): Pair<Int, JSONObject>? =
    withContext(Dispatchers.IO) {
      try {
        HiveHttp.send("$SERVICE/$path", method, mapOf("authorization" to "Bearer $ticket"), "{}")
      } catch (_: IOException) {
        null
      }
    }
}
