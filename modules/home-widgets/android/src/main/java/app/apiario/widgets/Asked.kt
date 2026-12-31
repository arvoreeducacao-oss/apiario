package app.apiario.widgets

import android.app.Activity
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import androidx.core.net.toUri

fun openIntent(context: Context, asked: String): PendingIntent =
  PendingIntent.getActivity(
    context,
    0,
    Intent(context, OpenActivity::class.java).setAction(Intent.ACTION_VIEW).setData("apiario-widget:$asked".toUri()),
    PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
  )

internal object Asked {
  private var waiting: String? = null

  @Volatile
  var onAsk: (() -> Unit)? = null

  @Synchronized
  fun take(): String? = waiting.also { waiting = null }

  fun open(context: Context, asked: String) {
    synchronized(this) { waiting = asked }
    val app = context.packageManager.getLaunchIntentForPackage(context.packageName) ?: return
    context.startActivity(app.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    onAsk?.invoke()
  }
}

internal abstract class DoorActivity : Activity() {
  protected fun pass(asked: String?) {
    asked?.let { Asked.open(applicationContext, it) }
    finish()
  }
}
