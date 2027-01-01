package app.apiario.share

import android.content.Context
import android.content.Intent
import android.content.pm.ShortcutInfo
import androidx.core.content.pm.ShortcutInfoCompat
import androidx.core.content.pm.ShortcutManagerCompat
import androidx.core.graphics.drawable.IconCompat

internal object Shortcuts {
  private const val PHOTO = "app.apiario.share.PHOTO"
  private const val ANY = "app.apiario.share.ANY"
  private const val MOST = 4
  private const val LONGEST_LABEL = 40

  fun offerNewest(context: Context, talks: List<Talk>) {
    talks.filter { it.at != null }.sortedByDescending { it.at }.take(MOST).asReversed().forEach { offer(context, it) }
  }

  fun offer(context: Context, talk: Talk) {
    val destination = Destination.of(talk.tool) ?: return
    val home = context.packageManager.getLaunchIntentForPackage(context.packageName) ?: return
    val shortcut = ShortcutInfoCompat.Builder(context, talk.key)
      .setShortLabel(talk.title.take(LONGEST_LABEL))
      .setLongLabel(talk.title)
      .setIcon(IconCompat.createWithResource(context, destination.face))
      .setIntent(Intent(home).setAction(Intent.ACTION_MAIN))
      .setCategories(if (destination.takes(SharedKind.FILE)) setOf(PHOTO, ANY) else setOf(PHOTO))
      .setExcludedFromSurfaces(ShortcutInfo.SURFACE_LAUNCHER)
      .setLongLived(true)
      .build()
    runCatching { ShortcutManagerCompat.pushDynamicShortcut(context, shortcut) }
  }

  fun forget(context: Context, tool: String?) {
    runCatching {
      val ids = ShortcutManagerCompat.getDynamicShortcuts(context)
        .map { it.id }
        .filter { tool == null || it.startsWith("$tool:") }
      ShortcutManagerCompat.removeLongLivedShortcuts(context, ids)
    }
  }
}
