package app.apiario.widgets

import androidx.annotation.DrawableRes

internal enum class Tool(
  val id: String,
  val label: String,
  val top: Long,
  val bottom: Long,
  val ink: Long,
  val glow: Long,
  val tile: Long?,
  @param:DrawableRes val logo: Int,
) {
  HIVE("hive", "Hive", 0xFF33302A, 0xFF1F1D18, 0xFFFFFFFF, 0xFFF05A35, 0xFF1F1D18, R.drawable.widget_logo_hive),
  POLEN("polen", "Pólen", 0xFF33302A, 0xFF1F1D18, 0xFFFFFFFF, 0xFFF2B533, 0xFF1F1D18, R.drawable.widget_logo_polen),
  ZUMZUM("zumzum", "ZumZum", 0xFF33302A, 0xFF1F1D18, 0xFFFFFFFF, 0xFFFFC21A, 0xFF1F1D18, R.drawable.widget_logo_zumzum),
  FAVO("favo", "Favo", 0xFF33302A, 0xFF1F1D18, 0xFFFFFFFF, 0xFF3FC3CF, 0xFF1F1D18, R.drawable.widget_logo_favo),
  COLMEIA("colmeia", "Colmeia", 0xFF33302A, 0xFF1F1D18, 0xFFFFFFFF, 0xFF4A5CC0, 0xFF1F1D18, R.drawable.widget_logo_colmeia),
  PROPOLIS("propolis", "Própolis", 0xFF33302A, 0xFF1F1D18, 0xFFFFFFFF, 0xFFA0643F, 0xFF1F1D18, R.drawable.widget_logo_propolis),
  REVOADA("revoada", "Revoada", 0xFF33302A, 0xFF1F1D18, 0xFFFFFFFF, 0xFFF2B533, 0xFF1F1D18, R.drawable.widget_logo_revoada);

  companion object {
    fun of(id: String?): Tool? = entries.find { it.id == id }

    fun listOf(ids: Iterable<String>): List<Tool> = ids.mapNotNull(::of).distinct()
  }
}
