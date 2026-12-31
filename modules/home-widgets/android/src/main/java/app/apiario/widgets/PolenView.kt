package app.apiario.widgets

import org.json.JSONArray
import org.json.JSONObject
import java.text.ParseException
import java.text.SimpleDateFormat
import java.util.Locale
import java.util.TimeZone

private const val SEAL_INFO = "phone-widget-v1"

internal class PolenCard(val id: String, val title: String, val stopped: Boolean, val view: PolenView?, val seen: Long?) {
  companion object {
    fun open(box: JSONObject, agreer: ByteArray, seen: Long?): PolenCard {
      val id = box.getString("id")
      return of(JSONObject(String(SealedBox.open(box.getJSONObject("box"), agreer, SEAL_INFO, id.toByteArray()))), id, seen)
    }

    fun of(content: JSONObject, id: String = content.getString("id"), seen: Long? = null): PolenCard {
      val view = content.optJSONObject("view")?.let(PolenView::of)
      return PolenCard(id, content.getString("title"), content.optString("state") == "stopped", view, view?.readAt ?: seen)
    }
  }
}

internal enum class PolenSize { SMALL, MEDIUM, LARGE }

internal class PolenView(
  val title: String,
  val note: String?,
  val link: String?,
  val readAt: Long,
  private val faces: Map<PolenSize, List<PolenPiece>>,
) {
  fun face(size: PolenSize): List<PolenPiece> = faces[size].orEmpty()

  companion object {
    fun of(json: JSONObject): PolenView {
      val faces = json.getJSONObject("faces")
      return PolenView(
        title = json.getString("title"),
        note = json.text("note"),
        link = json.text("link"),
        readAt = moment(json.getString("readAt")),
        faces = PolenSize.entries.associateWith { size ->
          faces.getJSONArray(size.name.lowercase(Locale.ROOT)).objects().mapNotNull(PolenPiece::of)
        },
      )
    }
  }
}

internal enum class PolenTone { STRONG, PLAIN, MUTED }

internal class PolenBar(val label: String, val value: String, val share: Float, val marked: Boolean)

internal class PolenSlice(val label: String, val value: String, val share: Float)

internal class PolenButton(val label: String, val link: String)

internal class PolenRow(val lead: String?, val title: String, val detail: String?, val link: String?)

internal sealed interface PolenPiece {
  class Words(val text: String, val tone: PolenTone) : PolenPiece

  class Number(val value: String, val label: String?) : PolenPiece

  class Progress(val share: Float) : PolenPiece

  class Ring(val share: Float, val center: String, val label: String?) : PolenPiece

  class Split(val slices: List<PolenSlice>) : PolenPiece

  class Bars(val bars: List<PolenBar>) : PolenPiece

  class Next(val lead: String?, val title: String, val detail: String?, val button: PolenButton?) : PolenPiece

  class Rows(val rows: List<PolenRow>) : PolenPiece

  class Go(val button: PolenButton) : PolenPiece

  companion object {
    fun of(json: JSONObject): PolenPiece? = when (json.optString("type")) {
      "text" -> Words(json.getString("text"), PolenTone.valueOf(json.getString("tone").uppercase(Locale.ROOT)))
      "number" -> Number(json.getString("value"), json.text("label"))
      "progress" -> Progress(json.share())
      "ring" -> Ring(json.share(), json.getString("center"), json.text("label"))
      "split" -> Split(
        json.getJSONArray("slices").objects().map { slice ->
          PolenSlice(slice.getString("label"), slice.getString("value"), slice.share())
        },
      )
      "bars" -> Bars(
        json.getJSONArray("bars").objects().map { bar ->
          PolenBar(bar.getString("label"), bar.getString("value"), bar.share(), bar.optBoolean("marked"))
        },
      )
      "next" -> Next(json.text("lead"), json.getString("title"), json.text("detail"), json.optJSONObject("button")?.button())
      "list" -> Rows(
        json.getJSONArray("rows").objects().map { row ->
          PolenRow(row.text("lead"), row.getString("title"), row.text("detail"), row.text("link"))
        },
      )
      "button" -> Go(json.button())
      else -> null
    }
  }
}

private fun JSONObject.share() = getDouble("share").toFloat().coerceIn(0f, 1f)

private fun JSONObject.button() = PolenButton(getString("label"), getString("link"))

internal fun JSONArray.objects(): List<JSONObject> = (0 until length()).map(::getJSONObject)

private fun moment(text: String): Long {
  for (pattern in listOf("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", "yyyy-MM-dd'T'HH:mm:ss'Z'")) {
    try {
      return SimpleDateFormat(pattern, Locale.ROOT).apply { timeZone = TimeZone.getTimeZone("UTC") }.parse(text)?.time ?: continue
    } catch (_: ParseException) {
      continue
    }
  }
  throw IllegalArgumentException("Not a moment: $text")
}
