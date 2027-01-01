package app.apiario.share

import android.content.Context
import android.content.Intent
import android.util.Base64
import androidx.core.content.pm.ShortcutInfoCompat
import androidx.core.content.pm.ShortcutManagerCompat
import androidx.core.graphics.drawable.IconCompat
import androidx.core.net.toUri

internal object Shortcuts {
  private const val PHOTO = "app.apiario.share.PHOTO"
  private const val ANY = "app.apiario.share.ANY"
  private const val MOST = 4
  private const val LONGEST_LABEL = 40
  private const val DOOR = "app.apiario.widgets.OpenActivity"

  fun follow(context: Context, tool: String, talks: List<Talk>) {
    forget(context) { it.startsWith("$tool:") && talks.none { talk -> talk.key == it } }
    Destination.entries.flatMap { Talks.of(context, it.id) }
      .filter { it.at != null }
      .sortedByDescending { it.at }
      .take(MOST)
      .asReversed()
      .forEach { offer(context, it) }
  }

  fun offer(context: Context, talk: Talk) {
    val destination = Destination.of(talk.tool) ?: return
    val shortcut = ShortcutInfoCompat.Builder(context, talk.key)
      .setShortLabel(talk.title.take(LONGEST_LABEL))
      .setLongLabel(talk.title)
      .setIcon(IconCompat.createWithResource(context, destination.face))
      .setIntent(door(context, talk))
      .setCategories(if (destination.takes(SharedKind.FILE)) setOf(PHOTO, ANY) else setOf(PHOTO))
      .setLongLived(true)
      .build()
    runCatching { ShortcutManagerCompat.pushDynamicShortcut(context, shortcut) }
  }

  fun forget(context: Context, isGone: (String) -> Boolean = { true }) {
    runCatching {
      val ids = ShortcutManagerCompat.getDynamicShortcuts(context).map { it.id }.filter(isGone)
      if (ids.isNotEmpty()) ShortcutManagerCompat.removeLongLivedShortcuts(context, ids)
    }
  }

  private fun door(context: Context, talk: Talk): Intent {
    val id = Base64.encodeToString(talk.id.toByteArray(), Base64.URL_SAFE or Base64.NO_WRAP or Base64.NO_PADDING)
    return Intent(Intent.ACTION_VIEW, "apiario-widget:talk/${talk.tool}/$id".toUri()).setClassName(context, DOOR)
  }
}
