package app.apiario.replies

import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject
import java.io.IOException
import java.net.ConnectException
import java.net.NoRouteToHostException
import java.net.UnknownHostException
import javax.net.ssl.SSLException

private const val SERVICE = "${BuildConfig.NOTICES}/notices/v1"
private const val READ_TRIES = 2

internal class ToolPush(
  val id: String,
  val tool: String,
  val url: String,
  val ticket: String,
  val title: String,
  val message: String,
  val quiet: Boolean,
) {
  companion object {
    fun of(title: String?, message: String?, body: String?): ToolPush? =
      try {
        val target = JSONObject(body.orEmpty())
        val push = ToolPush(
          id = target.optString("id"),
          tool = target.optString("tool"),
          url = target.optString("url"),
          ticket = target.optString("ticket"),
          title = title.orEmpty(),
          message = message.orEmpty(),
          quiet = target.optBoolean("quiet"),
        )
        push.takeIf { listOf(it.id, it.tool, it.url, it.ticket).none { part -> part.isEmpty() } }
      } catch (_: JSONException) {
        null
      }
  }
}

internal class ToolAction(private val json: JSONObject) {
  val id: String = json.getString("id")
  val label: String = json.getString("label")
  val writes: Boolean = json.getString("does") == "reply"
  val opens: String? = json.optString("url").takeIf { json.getString("does") == "open" && it.isNotEmpty() }
  val placeholder: String = json.optString("placeholder")

  fun toJson() = json
}

internal class ToolNotice(
  val push: ToolPush,
  val title: String,
  val subtitle: String,
  val body: String,
  val person: Boolean,
  val url: String,
  val actions: List<ToolAction>,
) {
  fun toJson(): String =
    JSONObject()
      .put("id", push.id)
      .put("tool", push.tool)
      .put("target", push.url)
      .put("ticket", push.ticket)
      .put("plainTitle", push.title)
      .put("plainMessage", push.message)
      .put("words", words())
      .toString()

  private fun words() =
    JSONObject()
      .put("title", title)
      .put("subtitle", subtitle)
      .put("body", body)
      .put("person", person)
      .put("url", url)
      .put("actions", JSONArray(actions.map(ToolAction::toJson)))

  companion object {
    fun of(push: ToolPush, words: JSONObject): ToolNotice {
      val actions = words.getJSONArray("actions")
      return ToolNotice(
        push = push,
        title = words.getString("title"),
        subtitle = words.optString("subtitle"),
        body = words.getString("body"),
        person = words.optBoolean("person"),
        url = words.getString("url"),
        actions = (0 until actions.length()).map { ToolAction(actions.getJSONObject(it)) },
      )
    }

    fun fromJson(text: String): ToolNotice =
      JSONObject(text).run {
        val push = ToolPush(
          id = getString("id"),
          tool = getString("tool"),
          url = getString("target"),
          ticket = getString("ticket"),
          title = getString("plainTitle"),
          message = getString("plainMessage"),
          quiet = true,
        )
        of(push, getJSONObject("words"))
      }
  }
}

internal enum class ToolAnswered { DONE, REFUSED, UNSURE }

internal object ToolNoticeRoad {
  fun read(push: ToolPush): ToolNotice? {
    repeat(READ_TRIES) {
      val (status, words) = try {
        HiveHttp.send("$SERVICE/notice", "GET", bearer(push.ticket), "")
      } catch (_: IOException) {
        return@repeat
      }
      return if (status == 200) runCatching { ToolNotice.of(push, words) }.getOrNull() else null
    }
    return null
  }

  fun answer(notice: ToolNotice, action: ToolAction, text: String?): ToolAnswered {
    val given = JSONObject().put("action", action.id).putOpt("text", text).toString()
    return try {
      val (status) = HiveHttp.send("$SERVICE/answer", "POST", bearer(notice.push.ticket), given, patiently = true)
      when {
        status == 200 || status == 409 -> ToolAnswered.DONE
        status >= 500 -> ToolAnswered.UNSURE
        else -> ToolAnswered.REFUSED
      }
    } catch (problem: IOException) {
      if (neverLeft(problem)) ToolAnswered.REFUSED else ToolAnswered.UNSURE
    }
  }

  private fun neverLeft(problem: IOException): Boolean =
    problem is UnknownHostException ||
      problem is ConnectException ||
      problem is NoRouteToHostException ||
      problem is SSLException

  private fun bearer(ticket: String) = mapOf("authorization" to "Bearer $ticket")
}
