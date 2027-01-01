package app.apiario.share

import androidx.annotation.DrawableRes
import androidx.annotation.StringRes

internal enum class SharedKind {
  SOUND,
  PHOTO,
  VIDEO,
  TEXT,
  FILE;

  companion object {
    fun of(mime: String): SharedKind = when (mime.substringBefore('/')) {
      "audio" -> SOUND
      "image" -> PHOTO
      "video" -> VIDEO
      else -> if (mime == "application/ogg") SOUND else FILE
    }

    fun of(mimes: List<String>): SharedKind = mimes.map { of(it) }.distinct().let { kinds ->
      when (kinds.size) {
        0 -> TEXT
        1 -> kinds.first()
        else -> FILE
      }
    }
  }
}

internal enum class Destination(
  val id: String,
  val label: String,
  @param:StringRes val begins: Int,
  @param:DrawableRes val logo: Int,
  @param:DrawableRes val face: Int,
) {
  ZUMZUM("zumzum", "ZumZum", R.string.share_begins_zumzum, R.drawable.share_logo_zumzum, R.drawable.share_zumzum),
  POLEN("polen", "Pólen", R.string.share_begins_polen, R.drawable.share_logo_polen, R.drawable.share_polen),
  HIVE("hive", "Hive", R.string.share_begins_hive, R.drawable.share_logo_hive, R.drawable.share_hive),
  PROPOLIS("propolis", "Própolis", R.string.share_begins_propolis, R.drawable.share_logo_propolis, R.drawable.share_propolis),
  REVOADA("revoada", "Revoada", R.string.share_begins_revoada, R.drawable.share_logo_revoada, R.drawable.share_revoada);

  fun takes(kind: SharedKind): Boolean = when (this) {
    ZUMZUM -> kind == SharedKind.SOUND
    PROPOLIS -> kind == SharedKind.PHOTO
    POLEN, HIVE, REVOADA -> true
  }

  @StringRes
  fun says(state: Talk.State): Int = when {
    state == Talk.State.WAITS -> R.string.share_waits
    this == PROPOLIS -> R.string.share_goes
    else -> R.string.share_works
  }

  companion object {
    private val listed = BuildConfig.TOOLS.split(' ')

    fun of(id: String): Destination? = entries.find { it.id == id && it.id in listed }

    fun offered(kind: SharedKind): List<Destination> = entries.filter { it.id in listed && it.takes(kind) }
  }
}
