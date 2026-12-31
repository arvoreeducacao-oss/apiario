package app.apiario.share

import android.app.Activity
import android.content.Intent
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.accessibility.AccessibilityEvent
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import android.widget.Toast
import kotlin.concurrent.thread

private const val PATIENCE_MS = 400L

internal class ShareActivity : Activity() {
  private val main = Handler(Looper.getMainLooper())
  private val showPreparing = Runnable { showPreparing() }

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    val incoming = Incoming.of(this, intent)
    if (incoming == null) {
      finish()
      return
    }
    main.postDelayed(showPreparing, PATIENCE_MS)
    thread(name = "share-inbox") {
      val outcome = runCatching { incoming.keep(applicationContext) }.getOrNull()
      runOnUiThread { if (!isFinishing && !isDestroyed) leave(outcome) }
    }
  }

  override fun onDestroy() {
    main.removeCallbacks(showPreparing)
    super.onDestroy()
  }

  private fun leave(outcome: Incoming.Outcome?) {
    if (outcome?.kept == true) {
      packageManager.getLaunchIntentForPackage(packageName)?.let {
        startActivity(it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
      }
    }
    messageOf(outcome)?.let { Toast.makeText(applicationContext, it, Toast.LENGTH_LONG).show() }
    finish()
  }

  private fun messageOf(outcome: Incoming.Outcome?): String? = when {
    outcome == null -> getString(R.string.share_nothing)
    outcome.tooLarge.isNotEmpty() -> getString(R.string.share_too_large, outcome.tooLarge.joinToString())
    outcome.unread.isNotEmpty() && outcome.kept -> getString(R.string.share_unread, outcome.unread.joinToString())
    outcome.tooMany -> getString(R.string.share_too_many)
    !outcome.kept -> getString(R.string.share_nothing)
    else -> null
  }

  private fun showPreparing() {
    val unit = resources.displayMetrics.density
    val card = LinearLayout(this).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.CENTER_VERTICAL
      setPadding((20 * unit).toInt(), (16 * unit).toInt(), (24 * unit).toInt(), (16 * unit).toInt())
      background = GradientDrawable().apply {
        setColor(Color.parseColor("#1F1D18"))
        cornerRadius = 20 * unit
      }
      addView(ProgressBar(context), LinearLayout.LayoutParams((28 * unit).toInt(), (28 * unit).toInt()))
      addView(
        TextView(context).apply {
          setText(R.string.share_preparing)
          setTextColor(Color.WHITE)
          textSize = 16f
          setPadding((14 * unit).toInt(), 0, 0, 0)
        },
      )
    }
    setContentView(
      FrameLayout(this).apply {
        addView(card, FrameLayout.LayoutParams(FrameLayout.LayoutParams.WRAP_CONTENT, FrameLayout.LayoutParams.WRAP_CONTENT, Gravity.CENTER))
      },
    )
    card.contentDescription = getString(R.string.share_preparing)
    card.sendAccessibilityEvent(AccessibilityEvent.TYPE_VIEW_FOCUSED)
  }
}
