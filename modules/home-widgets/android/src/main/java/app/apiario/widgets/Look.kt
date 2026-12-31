package app.apiario.widgets

import androidx.annotation.DrawableRes
import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject

internal enum class Backdrop(val id: String) {
  AURORA("aurora"),
  DARK("dark"),
  GLASS("glass"),
  TOOL("tool"),
  NONE("none");

  @DrawableRes
  fun drawable(kind: Kind): Int = when (this) {
    AURORA -> R.drawable.widget_aurora
    DARK -> R.drawable.widget_dark
    GLASS -> R.drawable.widget_glass
    TOOL -> if (kind == Kind.RECORD) R.drawable.widget_zumzum else R.drawable.widget_polen
    NONE -> 0
  }
}

internal enum class CellStyle(val id: String) { COLOR("color"), LIGHT("light"), GLASS("glass") }

internal data class Look(
  val backdrop: Backdrop,
  val tools: List<Tool>? = null,
  val cells: CellStyle = CellStyle.COLOR,
  val names: Boolean = true,
  val counts: Boolean = true,
  val widget: String? = null,
  val title: String? = null,
) {
  fun toJson(): String = JSONObject()
    .put("backdrop", backdrop.id)
    .put("tools", tools?.let { chosen -> JSONArray(chosen.map { it.id }) } ?: JSONObject.NULL)
    .put("cells", cells.id)
    .put("names", names)
    .put("counts", counts)
    .put("widget", widget ?: JSONObject.NULL)
    .put("title", title ?: JSONObject.NULL)
    .toString()

  companion object {
    fun read(kind: Kind, stored: String?): Look {
      val base = kind.defaultLook
      val json = try {
        JSONObject(stored ?: return base)
      } catch (_: JSONException) {
        return base
      }
      return Look(
        backdrop = Backdrop.entries.find { it.id == json.optString("backdrop") } ?: base.backdrop,
        tools = json.optJSONArray("tools")?.let { ids -> Tool.listOf((0 until ids.length()).map(ids::optString)) },
        cells = CellStyle.entries.find { it.id == json.optString("cells") } ?: base.cells,
        names = json.optBoolean("names", base.names),
        counts = json.optBoolean("counts", base.counts),
        widget = json.text("widget"),
        title = json.text("title"),
      )
    }
  }
}
